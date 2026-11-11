/**
 * Browns & Butter loyalty backend (zero dependencies, Node >= 18).
 *
 * Customer endpoints (read-only):
 *   POST /api/loyalty/cards           -> issue a new card, returns { cardId, token }
 *   GET  /api/loyalty/card            -> read own card (Authorization: Bearer <token>)
 *
 * Staff endpoints (require header  X-Staff-Key: <STAFF_API_KEY>):
 *   GET  /api/staff/cards/:cardId          -> look up card
 *   POST /api/staff/cards/:cardId/stamps   -> add one stamp
 *   POST /api/staff/cards/:cardId/redeem   -> redeem reward (resets stamps)
 *
 * Other:
 *   GET  /api/health                  -> { ok: true }
 *   GET  /api/wallet/pass             -> 501 until a real pass signer is configured
 *   GET  /*                           -> built frontend from ../dist (if present)
 *
 * Customers can never add stamps themselves: the card token only grants read access,
 * stamping requires the staff key. Tokens are stored as SHA-256 hashes only.
 */
import { createServer } from 'node:http';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, statSync, createReadStream } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 8787);
const DATA_FILE = process.env.DATA_FILE ?? join(here, 'data', 'cards.json');
const STATIC_DIR = resolve(process.env.STATIC_DIR ?? join(here, '..', 'dist'));
const STAFF_API_KEY = process.env.STAFF_API_KEY ?? '';
const TRUST_PROXY = process.env.TRUST_PROXY === 'true';

/* ---------------- config ---------------- */
function loadConfig() {
  const file = process.env.CONFIG_FILE ?? join(here, 'config.json');
  const cfg = JSON.parse(readFileSync(file, 'utf8'));
  const fail = (msg) => {
    throw new Error(`Invalid config (${file}): ${msg}`);
  };
  if (!Number.isInteger(cfg.totalStamps) || cfg.totalStamps < 1 || cfg.totalStamps > 30) fail('totalStamps must be an integer between 1 and 30');
  if (!Number.isInteger(cfg.initialStamps) || cfg.initialStamps < 0 || cfg.initialStamps >= cfg.totalStamps) fail('initialStamps must be >= 0 and smaller than totalStamps');
  if (!cfg.reward || typeof cfg.reward.id !== 'string' || typeof cfg.reward.title !== 'string' || typeof cfg.reward.description !== 'string') fail('reward needs id, title and description');
  if (cfg.reward.imageUrl != null && !/^(https:\/\/|\/)/.test(cfg.reward.imageUrl)) fail('reward.imageUrl must start with https:// or /');
  return cfg;
}
const CONFIG = loadConfig();

if (STAFF_API_KEY && STAFF_API_KEY.length < 16) {
  console.error('STAFF_API_KEY is too short — use at least 16 random characters.');
  process.exit(1);
}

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
  if (!existsSync(DATA_FILE)) return { cards: {} };
  // A file that exists but cannot be read must never be silently replaced by an
  // empty database — that would wipe every customer's stamps on the next write.
  try {
    const data = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    if (!data || typeof data.cards !== 'object' || data.cards === null) throw new Error('missing "cards"');
    return data;
  } catch (err) {
    console.error(`Cannot read card data from ${DATA_FILE}: ${err.message}\nRefusing to start so no data is overwritten.`);
    process.exit(1);
  }
}
const db = load();
const byTokenHash = new Map(Object.values(db.cards).map((c) => [c.tokenHash, c]));

function save() {
  mkdirSync(dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  renameSync(tmp, DATA_FILE);
}

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

function newCardId() {
  let id;
  do id = String(randomInt(10_000_000, 100_000_000));
  while (db.cards[id]);
  return id;
}

function view(card) {
  return {
    cardId: card.cardId,
    stamps: Math.min(card.stamps, CONFIG.totalStamps),
    totalStamps: CONFIG.totalStamps,
    reward: {
      id: CONFIG.reward.id,
      title: CONFIG.reward.title,
      description: CONFIG.reward.description,
      ...(CONFIG.reward.imageUrl ? { imageUrl: CONFIG.reward.imageUrl } : {}),
    },
    walletPass: WALLET_PASS_ENABLED ? { available: true, url: '/api/wallet/pass' } : { available: false },
    updatedAt: card.updatedAt,
  };
}

/* ---------------- http helpers ---------------- */
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'",
};

function send(res, status, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS,
    ...extra,
  });
  res.end(JSON.stringify(body));
}

function clientIp(req) {
  if (TRUST_PROXY) {
    const fwd = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return req.socket.remoteAddress ?? 'unknown';
}

/** Fixed-window rate limiter. */
function limiter(max, windowMs) {
  const hits = new Map();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (now >= entry.resetAt) hits.delete(key);
  }, windowMs);
  timer.unref();
  const current = (key) => {
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    return entry;
  };
  return {
    blocked: (key) => current(key).count >= max,
    hit: (key) => void current(key).count++,
    retryAfter: (key) => Math.max(1, Math.ceil((current(key).resetAt - Date.now()) / 1000)),
  };
}
const issueLimit = limiter(10, 60_000); // new cards per IP per minute
const staffFailLimit = limiter(10, 15 * 60_000); // wrong staff keys per IP per 15 min

function cardFromBearer(req) {
  const m = /^Bearer\s+([A-Za-z0-9_-]{20,128})$/.exec(req.headers.authorization ?? '');
  return m ? (byTokenHash.get(sha256(m[1])) ?? null) : null;
}

function staffKeyValid(req) {
  if (!STAFF_API_KEY) return false; // staff API disabled unless a key is configured
  // Compare fixed-length digests so the comparison leaks neither content nor length.
  const given = createHash('sha256').update(String(req.headers['x-staff-key'] ?? '')).digest();
  const expected = createHash('sha256').update(STAFF_API_KEY).digest();
  return timingSafeEqual(given, expected);
}

/* ---------------- static frontend ---------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

function serveStatic(req, res, pathname) {
  if (!existsSync(join(STATIC_DIR, 'index.html'))) return false;
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  let file = resolve(STATIC_DIR, `.${decoded}`);
  if (file !== STATIC_DIR && !file.startsWith(STATIC_DIR + sep)) return false; // path traversal
  const isFile = (f) => existsSync(f) && statSync(f).isFile();
  if (!isFile(file)) {
    if (extname(decoded)) return false; // missing asset -> 404
    file = join(STATIC_DIR, 'index.html'); // app routes -> index.html
  }
  const type = MIME[extname(file).toLowerCase()] ?? 'application/octet-stream';
  const immutable = file.startsWith(join(STATIC_DIR, 'assets') + sep);
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': statSync(file).size,
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    ...SECURITY_HEADERS,
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
  return true;
}

/* ---------------- routes ---------------- */
function handle(req, res) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  const ip = clientIp(req);

  if (!path.startsWith('/api/')) {
    if ((req.method === 'GET' || req.method === 'HEAD') && serveStatic(req, res, path)) return;
    return send(res, 404, { error: 'not_found' });
  }

  if (path === '/api/health') return send(res, 200, { ok: true });

  if (path === '/api/loyalty/cards') {
    if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' }, { Allow: 'POST' });
    if (issueLimit.blocked(ip)) return send(res, 429, { error: 'too_many_requests' }, { 'Retry-After': issueLimit.retryAfter(ip) });
    issueLimit.hit(ip);
    const token = randomBytes(32).toString('base64url');
    const cardId = newCardId();
    const now = new Date().toISOString();
    const card = {
      cardId,
      tokenHash: sha256(token),
      stamps: CONFIG.initialStamps, // welcome stamp
      createdAt: now,
      updatedAt: now,
      history: [{ type: 'welcome', at: now }],
    };
    db.cards[cardId] = card;
    byTokenHash.set(card.tokenHash, card);
    save();
    return send(res, 201, { cardId, token });
  }

  if (path === '/api/loyalty/card') {
    if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET' });
    const card = cardFromBearer(req);
    if (!card) return send(res, 401, { error: 'unauthorized' });
    return send(res, 200, view(card));
  }

  if (path.startsWith('/api/staff/')) {
    if (staffFailLimit.blocked(ip)) return send(res, 429, { error: 'too_many_requests' }, { 'Retry-After': staffFailLimit.retryAfter(ip) });
    if (!staffKeyValid(req)) {
      staffFailLimit.hit(ip);
      return send(res, 403, { error: 'forbidden' });
    }
    const staff = /^\/api\/staff\/cards\/(\d{8})(?:\/(stamps|redeem))?$/.exec(path);
    if (!staff) return send(res, 404, { error: 'not_found' });
    const card = db.cards[staff[1]];
    if (!card) return send(res, 404, { error: 'card_not_found' });
    const action = staff[2];
    const now = new Date().toISOString();

    if (!action) {
      if (req.method !== 'GET') return send(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET' });
      return send(res, 200, view(card));
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' }, { Allow: 'POST' });

    if (action === 'stamps') {
      if (card.stamps >= CONFIG.totalStamps) return send(res, 409, { error: 'card_full', card: view(card) });
      card.stamps += 1;
      card.history.push({ type: 'stamp', at: now });
    } else {
      if (card.stamps < CONFIG.totalStamps) return send(res, 409, { error: 'reward_locked', card: view(card) });
      card.stamps = 0;
      card.history.push({ type: 'redeem', rewardId: CONFIG.reward.id, at: now });
    }
    card.updatedAt = now;
    save();
    return send(res, 200, view(card));
  }

  if (path === '/api/wallet/pass') {
    // Intentionally not faked. Plug a real .pkpass generator in here.
    return send(res, 501, { error: 'wallet_pass_not_configured' });
  }

  return send(res, 404, { error: 'not_found' });
}

const server = createServer((req, res) => {
  try {
    handle(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) send(res, 500, { error: 'internal_error' });
    else res.end();
  }
});

server.listen(PORT, () => {
  console.log(`Browns & Butter loyalty API on http://localhost:${PORT}`);
  if (!STAFF_API_KEY) console.log('  STAFF_API_KEY not set → staff stamping endpoints are disabled.');
  console.log(`  Frontend: ${existsSync(join(STATIC_DIR, 'index.html')) ? `serving ${STATIC_DIR}` : 'not built (run "npm run build")'}`);
  console.log(`  Apple Wallet passes: ${WALLET_PASS_ENABLED ? 'enabled' : 'not configured (button stays disabled)'}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
