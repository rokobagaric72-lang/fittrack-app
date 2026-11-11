/**
 * JSON-file persistence (single process). All writes are atomic (temp file + fsync + rename).
 * The data layout is versioned; older files are migrated in place and the original is kept as a backup.
 *
 * For multi-store / multi-instance deployments swap this module for a database (see docs/PRODUKT.md);
 * the rest of the server only uses the plain objects returned here.
 */
import { closeSync, copyFileSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeSync } from 'node:fs';
import { dirname } from 'node:path';

export const SCHEMA_VERSION = 2;

export function defaultSettings(defaults = {}) {
  return {
    stampsPerReward: defaults.totalStamps ?? 10,
    welcomeStamps: 0, // privacy/business friendly default: no welcome stamp unless enabled
    reward: {
      id: defaults.reward?.id ?? 'free-bowl',
      title: defaults.reward?.title ?? 'Deine nächste Bowl geht auf uns!',
      description: defaults.reward?.description ?? 'Eine Signature Bowl deiner Wahl – mit echtem Açaí.',
      imageUrl: defaults.reward?.imageUrl ?? null,
    },
    maxStampsPerVisit: 5,
    duplicateWindowSeconds: 60,
    voidWindowMinutes: 10,
    promotions: [],
  };
}

function emptyDb(defaults) {
  return {
    version: SCHEMA_VERSION,
    settings: defaultSettings(defaults),
    cards: {},
    transactions: [],
    rewards: [],
    users: {},
    sessions: {},
    audit: [],
    usedScanNonces: {},
    idempotency: {},
    walletPasses: {},
    walletRegistrations: {},
  };
}

/** v1 (prototype): { cards: { id: { cardId, tokenHash, stamps, createdAt, updatedAt, history[] } } } */
function migrateV1(old, defaults) {
  const db = emptyDb(defaults);
  if (Number.isInteger(defaults.initialStamps)) db.settings.welcomeStamps = defaults.initialStamps;
  let n = 0;
  const txId = () => `tx_migrated_${++n}`;
  for (const c of Object.values(old.cards ?? {})) {
    let round = 1;
    for (const h of c.history ?? []) {
      if (h.type === 'redeem') {
        const id = txId();
        db.transactions.push({ id, cardId: c.cardId, type: 'redeem', amount: 0, round, at: h.at, actor: 'migration', method: 'legacy' });
        db.rewards.push({ id: `rw_migrated_${n}`, cardId: c.cardId, round, title: db.settings.reward.title, unlockedAt: h.at, redeemedAt: h.at, redeemedBy: 'migration', transactionId: id });
        round++;
      } else {
        db.transactions.push({ id: txId(), cardId: c.cardId, type: 'stamp', amount: 1, round, at: h.at, actor: h.type === 'welcome' ? 'system' : 'migration', method: h.type === 'welcome' ? 'welcome' : 'legacy' });
      }
    }
    const target = db.settings.stampsPerReward;
    const stamps = Math.min(c.stamps ?? 0, target);
    const lastStamp = [...(c.history ?? [])].reverse().find((h) => h.type === 'stamp');
    db.cards[c.cardId] = {
      cardId: c.cardId,
      tokenHash: c.tokenHash,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      round,
      stamps,
      target,
      lastStampAt: lastStamp?.at ?? null,
      lastEvent: null,
      qrVersion: 1,
    };
    if (stamps >= target) {
      db.rewards.push({ id: `rw_migrated_open_${c.cardId}`, cardId: c.cardId, round, title: db.settings.reward.title, unlockedAt: c.updatedAt, redeemedAt: null, redeemedBy: null, transactionId: null });
    }
  }
  return db;
}

function validate(db) {
  for (const key of ['settings', 'cards', 'users', 'sessions', 'usedScanNonces', 'idempotency', 'walletPasses', 'walletRegistrations']) {
    if (!db[key] || typeof db[key] !== 'object') throw new Error(`missing "${key}"`);
  }
  for (const key of ['transactions', 'rewards', 'audit']) if (!Array.isArray(db[key])) throw new Error(`missing "${key}"`);
}

export function openStore(file, { defaults = {}, log = console } = {}) {
  let db;
  if (!existsSync(file)) {
    db = emptyDb(defaults);
  } else {
    // A file that exists but cannot be read must never be silently replaced.
    let raw;
    try {
      raw = JSON.parse(readFileSync(file, 'utf8'));
    } catch (err) {
      throw new Error(`Cannot read data file ${file}: ${err.message}. Refusing to start so no data is overwritten.`);
    }
    if (raw.version === SCHEMA_VERSION) {
      db = raw;
    } else if (!raw.version && raw.cards && typeof raw.cards === 'object') {
      const backup = `${file}.v1-backup-${Date.now()}.json`;
      copyFileSync(file, backup);
      db = migrateV1(raw, defaults);
      log.info?.(`Migrated data file to schema v${SCHEMA_VERSION} (backup: ${backup})`);
    } else {
      throw new Error(`Unsupported data file version ${raw.version} in ${file}`);
    }
    try {
      validate(db);
    } catch (err) {
      throw new Error(`Data file ${file} is invalid: ${err.message}. Refusing to start.`);
    }
  }

  function save() {
    mkdirSync(dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    const fd = openSync(tmp, 'w', 0o600);
    try {
      writeSync(fd, JSON.stringify(db));
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    renameSync(tmp, file);
  }

  save(); // creates the file on first start and persists a migration
  return { db, save };
}
