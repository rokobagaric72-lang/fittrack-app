/** Staff/admin accounts, password hashing (scrypt) and cookie sessions. */
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { HttpError, randomToken, sha256 } from './util.mjs';

const scrypt = promisify(scryptCb);
const N = 16384;
const R = 8;
const P = 1;
const KEYLEN = 64;
const SCRYPT_OPTS = { maxmem: 64 * 1024 * 1024 };

export const ROLES = ['staff', 'admin'];
export const SESSION_COOKIE = 'mb_session';
const SESSION_HOURS = { staff: 12, admin: 8 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEYLEN, { N, r: R, p: P, ...SCRYPT_OPTS });
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password, stored) {
  const [alg, n, r, p, salt, hash] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(hash, 'base64');
  const key = await scrypt(password, Buffer.from(salt, 'base64'), expected.length, { N: +n, r: +r, p: +p, ...SCRYPT_OPTS });
  return timingSafeEqual(key, expected);
}

// Keeps login timing identical for unknown usernames.
const DUMMY_HASH = ['scrypt', N, R, P, Buffer.alloc(16).toString('base64'), Buffer.alloc(64).toString('base64')].join('$');

export function validateUsername(name) {
  if (typeof name !== 'string' || !/^[a-z0-9._-]{3,32}$/.test(name)) throw new HttpError(400, 'invalid_username');
  return name;
}

export function validatePassword(pw) {
  if (typeof pw !== 'string' || pw.length < 12 || pw.length > 200) throw new HttpError(400, 'weak_password');
  return pw;
}

/** 16 chars from an unambiguous alphabet (~90 bits), grouped for easy typing. */
export function generatePassword() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(16);
  const chars = [...bytes].map((b) => alphabet[b % alphabet.length]);
  return [0, 4, 8, 12].map((i) => chars.slice(i, i + 4).join('')).join('-');
}

export function publicUser(u) {
  return { username: u.username, role: u.role, active: u.active, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt };
}

export function createAuth({ store, now }) {
  const { db } = store;

  async function createUser({ username, password, role }) {
    validateUsername(username);
    validatePassword(password);
    if (!ROLES.includes(role)) throw new HttpError(400, 'invalid_role');
    if (db.users[username]) throw new HttpError(409, 'user_exists');
    db.users[username] = {
      username,
      role,
      passwordHash: await hashPassword(password),
      active: true,
      createdAt: new Date(now()).toISOString(),
      lastLoginAt: null,
    };
    return publicUser(db.users[username]);
  }

  async function setPassword(username, password) {
    validatePassword(password);
    const user = db.users[username];
    if (!user) throw new HttpError(404, 'user_not_found');
    user.passwordHash = await hashPassword(password);
    revokeSessionsOf(username);
  }

  async function login(username, password) {
    const user = typeof username === 'string' ? db.users[username.trim().toLowerCase()] : undefined;
    const ok = await verifyPassword(String(password ?? ''), user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok || !user.active) return null;
    const token = randomToken(32);
    const hours = SESSION_HOURS[user.role] ?? 8;
    db.sessions[sha256(token)] = { username: user.username, createdAt: now(), expiresAt: now() + hours * 3600_000 };
    user.lastLoginAt = new Date(now()).toISOString();
    return { token, user: publicUser(user), maxAge: hours * 3600 };
  }

  function sessionFrom(req) {
    const cookie = String(req.headers.cookie ?? '');
    const m = new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([A-Za-z0-9_-]{20,})`).exec(cookie);
    if (!m) return null;
    const key = sha256(m[1]);
    const s = db.sessions[key];
    if (!s || s.expiresAt <= now()) return null;
    const user = db.users[s.username];
    if (!user || !user.active) return null;
    return { key, user };
  }

  function logout(req) {
    const s = sessionFrom(req);
    if (s) delete db.sessions[s.key];
    return !!s;
  }

  function revokeSessionsOf(username) {
    for (const [k, s] of Object.entries(db.sessions)) if (s.username === username) delete db.sessions[k];
  }

  function prune() {
    for (const [k, s] of Object.entries(db.sessions)) if (s.expiresAt <= now()) delete db.sessions[k];
  }

  return { createUser, setPassword, login, logout, sessionFrom, revokeSessionsOf, prune };
}

export function sessionCookie(token, { maxAge, secure }) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export function clearedSessionCookie({ secure }) {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`;
}
