/**
 * Browns & Butter loyalty backend (zero dependencies, Node >= 18).
 *
 * Customer endpoints (read-only):
 *   POST /api/loyalty/cards           -> issue a new card, returns { cardId, token }
 *   GET  /api/loyalty/card            -> read own card (Authorization: Bearer <token>)
 *
 * Staff endpoints (require header  X-Staff-Key: <STAFF_API_KEY>):
 *   POST /api/staff/cards/:cardId/stamps   -> add one stamp
 *   POST /api/staff/cards/:cardId/redeem   -> redeem reward (resets stamps)
 *   GET  /api/staff/cards/:cardId          -> look up card
 *
 * Apple Wallet:
 *   GET  /api/wallet/pass             -> 501 until a real pass signer is configured
 *
 * Customers can never add stamps themselves: the card token only grants read access,
 * stamping requires the staff key. Tokens are stored as SHA-256 hashes only.
 */
import { createServer } from 'node:http';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 8787);
const DATA_FILE = process.env.DATA_FILE ?? join(here, 'data', 'cards.json');
const STAFF_API_KEY = process.env.STAFF_API_KEY ?? '';
const CONFIG = JSON.parse(readFileSync(process.env.CONFIG_FILE ?? join(here, 'config.json'), 'utf8'));

// Wallet passes are only advertised when a real signing setup exists.
// (Pass Type ID certificate + WWDR cert + a pass generator; see README.)
const WALLET_PASS_ENABLED =
  process.env.WALLET_PASS_ENABLED === 'true' &&
  !!process.env.WALLET_PASS_TYPE_ID &&
  !!process.env.WALLET_TEAM_ID &&
  !!process.env.WALLET_CERT_PATH &&
  existsSync(process.env.WALLET_CERT_PATH);

/* ---------------- storage ---------------- */
function load() {
  try {
    return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { cards: {} };
  }
}
let db = load();
function save() {
  mkdirSync(dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(db, null, 2));
  renameSync(tmp, DATA_FILE);
}

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

function newCardId() {
  let id;
  do id = String(randomInt(10_000_000, 99_999_999));
  while (db.cards[id]);
  return id;
}

function view(card) {
  return {
    cardId: card.cardId,
    stamps: card.stamps,
    totalStamps: CONFIG.totalStamps,
    reward: {
      id: CONFIG.reward.id,
      title: CONFIG.reward.title,
      description: CONFIG.reward.description,
      ...(CONFIG.reward.imageUrl ? { imageUrl: CONFIG.reward.imageUrl } : {}),
    },
    walletPass: WALLET_PASS_ENABLED
      ? { available: true, url: `/api/wallet/pass?card=${card.cardId}` }
      : { available: false },
    updatedAt: card.updatedAt,
  };
}

/* ---------------- http helpers ---------------- */
function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

function cardFromBearer(req) {
  const m = /^Bearer\s+([A-Za-z0-9_-]{20,})$/.exec(req.headers.authorization ?? '');
  if (!m) return null;
  const hash = sha256(m[1]);
  return Object.values(db.cards).find((c) => c.tokenHash === hash) ?? null;
}

function isStaff(req) {
  if (!STAFF_API_KEY) return false; // staff API disabled unless a key is configured
  const given = Buffer.from(String(req.headers['x-staff-key'] ?? ''));
  const expected = Buffer.from(STAFF_API_KEY);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// Very small per-IP limiter for card issuing.
const issued = new Map();
function allowIssue(ip) {
  const now = Date.now();
  const hits = (issued.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (hits.length >= 10) return false;
  hits.push(now);
  issued.set(ip, hits);
  return true;
}

/* ---------------- routes ---------------- */
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname.replace(/\/+$/, '');

  if (req.method === 'POST' && path === '/api/loyalty/cards') {
    if (!allowIssue(req.socket.remoteAddress ?? '')) return send(res, 429, { error: 'too_many_requests' });
    const token = randomBytes(32).toString('base64url');
    const cardId = newCardId();
    const now = new Date().toISOString();
    db.cards[cardId] = {
      cardId,
      tokenHash: sha256(token),
      stamps: CONFIG.initialStamps, // welcome stamp
      createdAt: now,
      updatedAt: now,
      history: [{ type: 'welcome', at: now }],
    };
    save();
    return send(res, 201, { cardId, token });
  }

  if (req.method === 'GET' && path === '/api/loyalty/card') {
    const card = cardFromBearer(req);
    if (!card) return send(res, 401, { error: 'unauthorized' });
    return send(res, 200, view(card));
  }

  const staff = /^\/api\/staff\/cards\/(\d{8})(?:\/(stamps|redeem))?$/.exec(path);
  if (staff) {
    if (!isStaff(req)) return send(res, 403, { error: 'forbidden' });
    const card = db.cards[staff[1]];
    if (!card) return send(res, 404, { error: 'card_not_found' });
    const action = staff[2];
    const now = new Date().toISOString();

    if (req.method === 'GET' && !action) return send(res, 200, view(card));

    if (req.method === 'POST' && action === 'stamps') {
      if (card.stamps >= CONFIG.totalStamps) return send(res, 409, { error: 'card_full', card: view(card) });
      card.stamps += 1;
      card.updatedAt = now;
      card.history.push({ type: 'stamp', at: now });
      save();
      return send(res, 200, view(card));
    }

    if (req.method === 'POST' && action === 'redeem') {
      if (card.stamps < CONFIG.totalStamps) return send(res, 409, { error: 'reward_locked', card: view(card) });
      card.stamps = 0;
      card.updatedAt = now;
      card.history.push({ type: 'redeem', rewardId: CONFIG.reward.id, at: now });
      save();
      return send(res, 200, view(card));
    }
    return send(res, 405, { error: 'method_not_allowed' });
  }

  if (path === '/api/wallet/pass') {
    // Intentionally not faked. Plug a real .pkpass generator in here.
    return send(res, 501, { error: 'wallet_pass_not_configured' });
  }

  return send(res, 404, { error: 'not_found' });
});

server.listen(PORT, () => {
  console.log(`Browns & Butter loyalty API on http://localhost:${PORT}`);
  if (!STAFF_API_KEY) console.log('  STAFF_API_KEY not set → staff stamping endpoints are disabled.');
  console.log(`  Apple Wallet passes: ${WALLET_PASS_ENABLED ? 'enabled' : 'not configured (button stays disabled)'}`);
});
