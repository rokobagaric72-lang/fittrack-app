/**
 * Loyalty domain logic: cards, stamps, rewards, rounds, voids, search, stats and GDPR export/delete.
 * Every mutating function validates first, then mutates, then saves — all synchronously, so a request
 * can never observe or persist a half-applied change (Node runs one handler at a time).
 */
import { progress } from '../../shared/messages.js';
import { HttpError, randomDigits, randomId, randomToken, sha256 } from './util.mjs';

const IDEMPOTENCY_TTL_MS = 24 * 3600_000;
const DAY_MS = 24 * 3600_000;

export function formatMemberNumber(cardId) {
  return `${cardId.slice(0, 4)} ${cardId.slice(4)}`;
}

export function createLoyalty({ store, now, qr, walletInfo = () => ({ available: false }), onCardChanged = () => {} }) {
  const { db } = store;
  const iso = () => new Date(now()).toISOString();
  const tokenIndex = new Map(Object.values(db.cards).map((c) => [c.tokenHash, c]));

  /* ---------------- helpers ---------------- */
  function newCardId() {
    let id;
    do id = randomDigits(8);
    while (db.cards[id]);
    return id;
  }

  function getCard(cardId) {
    const card = typeof cardId === 'string' ? db.cards[cardId] : undefined;
    if (!card) throw new HttpError(404, 'card_not_found');
    return card;
  }

  function cardByToken(token) {
    if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{20,128}$/.test(token)) return null;
    return tokenIndex.get(sha256(token)) ?? null;
  }

  function activePromotion(at = now()) {
    return (
      db.settings.promotions.find(
        (p) => p.active && (!p.startsAt || Date.parse(p.startsAt) <= at) && (!p.endsAt || at < Date.parse(p.endsAt)),
      ) ?? null
    );
  }

  const openReward = (card) => db.rewards.find((r) => r.cardId === card.cardId && r.round === card.round && !r.redeemedAt) ?? null;

  function cardView(card) {
    const p = progress(card.stamps, card.target);
    const { reward } = db.settings;
    return {
      cardId: card.cardId,
      memberNumber: formatMemberNumber(card.cardId),
      stamps: p.stamps,
      totalStamps: p.target,
      round: card.round,
      rewardStatus: p.complete ? 'ready' : 'collecting',
      reward: { id: reward.id, title: reward.title, description: reward.description, ...(reward.imageUrl ? { imageUrl: reward.imageUrl } : {}) },
      rewardsRedeemed: db.rewards.filter((r) => r.cardId === card.cardId && r.redeemedAt).length,
      lastStampAt: card.lastStampAt,
      lastEvent: card.lastEvent,
      updatedAt: card.updatedAt,
      walletPass: walletInfo(card),
    };
  }

  const txView = (tx) => ({ ...tx });

  /* ---------------- idempotency ---------------- */
  function idemKey(actor, key) {
    if (key == null) return null;
    if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(key)) throw new HttpError(400, 'invalid_idempotency_key');
    return `${actor}:${key}`;
  }
  function replay(k) {
    const hit = k && db.idempotency[k];
    return hit ? { status: hit.status, body: { ...hit.body, replayed: true } } : null;
  }
  function remember(k, result) {
    if (k) db.idempotency[k] = { at: now(), status: result.status, body: result.body };
  }

  /* ---------------- cards ---------------- */
  function createCard() {
    const s = db.settings;
    const token = randomToken(32);
    const cardId = newCardId();
    const t = iso();
    const target = s.stampsPerReward;
    const welcome = Math.min(Math.max(0, s.welcomeStamps | 0), target - 1);
    const card = { cardId, tokenHash: sha256(token), createdAt: t, updatedAt: t, round: 1, stamps: welcome, target, lastStampAt: null, lastEvent: welcome ? 'welcome' : null, qrVersion: 1 };
    db.cards[cardId] = card;
    tokenIndex.set(card.tokenHash, card);
    if (welcome) db.transactions.push({ id: randomId('tx'), cardId, type: 'stamp', amount: welcome, round: 1, at: t, actor: 'system', method: 'welcome' });
    store.save();
    return { cardId, token };
  }

  /* ---------------- stamping ---------------- */
  function stamp({ cardId, quantity = 1, scanCode, actor, idempotencyKey, confirmDuplicate = false }) {
    const s = db.settings;
    const k = idemKey(actor, idempotencyKey);
    const prior = replay(k);
    if (prior) return prior;

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > s.maxStampsPerVisit) throw new HttpError(400, 'invalid_quantity', { max: s.maxStampsPerVisit });

    let method = 'manual';
    let scan = null;
    if (scanCode != null) {
      scan = qr.verify(scanCode);
      if (cardId && scan.cardId !== cardId) throw new HttpError(400, 'qr_card_mismatch');
      cardId = scan.cardId;
      method = scan.kind === 'wallet' ? 'wallet_qr' : 'qr';
    }
    const card = getCard(cardId);
    if (scan?.kind === 'wallet' && scan.version !== card.qrVersion) throw new HttpError(400, 'qr_revoked');
    if (scan?.kind === 'rotating' && db.usedScanNonces[scan.nonce]) throw new HttpError(409, 'qr_already_used');
    if (card.stamps >= card.target) throw new HttpError(409, 'reward_ready', { card: cardView(card) });

    const sinceLast = card.lastStampAt ? now() - Date.parse(card.lastStampAt) : Infinity;
    if (!confirmDuplicate && sinceLast < s.duplicateWindowSeconds * 1000) {
      throw new HttpError(409, 'possible_duplicate', { secondsAgo: Math.max(1, Math.round(sinceLast / 1000)), card: cardView(card) });
    }

    const promo = activePromotion();
    const amount = Math.min(quantity * (promo?.multiplier ?? 1), card.target - card.stamps);
    const t = iso();
    card.stamps += amount;
    card.lastStampAt = t;
    card.updatedAt = t;
    card.lastEvent = 'stamp';
    if (scan?.kind === 'rotating') db.usedScanNonces[scan.nonce] = scan.expiresAt;
    const tx = { id: randomId('tx'), cardId: card.cardId, type: 'stamp', amount, round: card.round, at: t, actor, method, ...(promo ? { promotionId: promo.id } : {}) };
    db.transactions.push(tx);

    const unlocked = card.stamps >= card.target;
    if (unlocked) {
      card.lastEvent = 'unlocked';
      db.rewards.push({ id: randomId('rw'), cardId: card.cardId, round: card.round, rewardId: s.reward.id, title: s.reward.title, unlockedAt: t, redeemedAt: null, redeemedBy: null, transactionId: null });
    }

    const result = { status: 200, body: { card: cardView(card), transaction: txView(tx), unlocked, promotion: promo ? { id: promo.id, name: promo.name } : null } };
    remember(k, result);
    store.save();
    onCardChanged(card, 'stamp');
    return result;
  }

  /* ---------------- rewards ---------------- */
  function redeem({ cardId, actor, idempotencyKey }) {
    const k = idemKey(actor, idempotencyKey);
    const prior = replay(k);
    if (prior) return prior;

    const card = getCard(cardId);
    const reward = openReward(card);
    if (!reward || card.stamps < card.target) throw new HttpError(409, 'reward_not_ready', { card: cardView(card) });

    const t = iso();
    const tx = { id: randomId('tx'), cardId: card.cardId, type: 'redeem', amount: 0, round: card.round, at: t, actor, method: 'staff', rewardId: reward.id, rewardTitle: reward.title };
    db.transactions.push(tx);
    reward.redeemedAt = t;
    reward.redeemedBy = actor;
    reward.transactionId = tx.id;
    // New round. A changed "stamps per reward" setting takes effect here.
    card.round += 1;
    card.stamps = 0;
    card.target = db.settings.stampsPerReward;
    card.lastEvent = 'redeem';
    card.updatedAt = t;

    const result = { status: 200, body: { card: cardView(card), transaction: txView(tx), reward: { ...reward } } };
    remember(k, result);
    store.save();
    onCardChanged(card, 'redeem');
    return result;
  }

  /* ---------------- corrections ---------------- */
  function voidTransaction({ txId, actor, role }) {
    const tx = db.transactions.find((x) => x.id === txId);
    if (!tx) throw new HttpError(404, 'transaction_not_found');
    if (tx.type !== 'stamp' || tx.method === 'welcome') throw new HttpError(400, 'not_voidable');
    if (tx.voidedAt) throw new HttpError(409, 'already_voided');
    const card = getCard(tx.cardId);
    if (tx.round !== card.round) throw new HttpError(409, 'round_closed');
    if (role !== 'admin') {
      if (tx.actor !== actor) throw new HttpError(403, 'not_your_transaction');
      if (now() - Date.parse(tx.at) > db.settings.voidWindowMinutes * 60_000) throw new HttpError(409, 'void_window_passed');
    }

    const t = iso();
    card.stamps = Math.max(0, card.stamps - tx.amount);
    const open = openReward(card);
    if (open && card.stamps < card.target) db.rewards.splice(db.rewards.indexOf(open), 1);
    tx.voidedAt = t;
    tx.voidedBy = actor;
    const lastValid = [...db.transactions].reverse().find((x) => x.cardId === card.cardId && x.type === 'stamp' && !x.voidedAt && x.method !== 'welcome' && x.round === card.round);
    card.lastStampAt = lastValid?.at ?? null;
    card.lastEvent = 'void';
    card.updatedAt = t;
    db.transactions.push({ id: randomId('tx'), cardId: card.cardId, type: 'void', amount: -tx.amount, round: card.round, at: t, actor, method: 'staff', refId: tx.id });
    store.save();
    onCardChanged(card, 'void');
    return { card: cardView(card), voided: txView(tx) };
  }

  function revokeQr(cardId) {
    const card = getCard(cardId);
    card.qrVersion += 1;
    card.updatedAt = iso();
    card.lastEvent = 'qr_revoked';
    store.save();
    onCardChanged(card, 'qr_revoked');
    return cardView(card);
  }

  /* ---------------- queries ---------------- */
  function search(q) {
    const digits = String(q ?? '').replace(/\D/g, '').slice(0, 8);
    const cards = Object.values(db.cards)
      .filter((c) => !digits || c.cardId.startsWith(digits))
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
      .slice(0, 25);
    return cards.map(cardView);
  }

  function customerDetail(cardId, { walletStatus } = {}) {
    const card = getCard(cardId);
    return {
      card: cardView(card),
      createdAt: card.createdAt,
      qrVersion: card.qrVersion,
      transactions: db.transactions.filter((t) => t.cardId === cardId).slice(-100).reverse(),
      rewards: db.rewards.filter((r) => r.cardId === cardId).reverse(),
      wallet: walletStatus ? walletStatus(card) : null,
    };
  }

  function recentTransactions({ actor, limit = 20 } = {}) {
    const out = [];
    for (let i = db.transactions.length - 1; i >= 0 && out.length < limit; i--) {
      const t = db.transactions[i];
      if (t.type === 'void' || t.method === 'welcome') continue;
      if (actor && t.actor !== actor) continue;
      out.push({ ...t, memberNumber: formatMemberNumber(t.cardId), cardExists: !!db.cards[t.cardId] });
    }
    return out;
  }

  function stats() {
    const since30 = now() - 30 * DAY_MS;
    const today = new Date(now()).toISOString().slice(0, 10);
    const daysByCard = new Map();
    let stampsIssued = 0;
    let stampsToday = 0;
    const active = new Set();
    const daily = new Map();
    for (const t of db.transactions) {
      if (t.type !== 'stamp' || t.voidedAt || t.method === 'welcome' || !db.cards[t.cardId]) continue;
      stampsIssued += t.amount;
      const day = t.at.slice(0, 10);
      if (day === today) stampsToday += t.amount;
      if (Date.parse(t.at) >= since30) active.add(t.cardId);
      if (Date.parse(t.at) >= now() - 14 * DAY_MS) daily.set(day, (daily.get(day) ?? 0) + t.amount);
      if (!daysByCard.has(t.cardId)) daysByCard.set(t.cardId, new Set());
      daysByCard.get(t.cardId).add(day);
    }
    const last14 = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(now() - i * DAY_MS).toISOString().slice(0, 10);
      last14.push({ day, stamps: daily.get(day) ?? 0 });
    }
    return {
      customers: Object.keys(db.cards).length,
      activeCustomers30d: active.size,
      returningCustomers: [...daysByCard.values()].filter((d) => d.size >= 2).length,
      stampsIssued,
      stampsToday,
      rewardsRedeemed: db.rewards.filter((r) => r.redeemedAt && db.cards[r.cardId]).length,
      rewardsOpen: db.rewards.filter((r) => !r.redeemedAt && db.cards[r.cardId]).length,
      last14Days: last14,
      activePromotion: activePromotion(),
    };
  }

  /* ---------------- GDPR ---------------- */
  function exportCustomer(cardId, { walletStatus } = {}) {
    const card = getCard(cardId);
    const { tokenHash: _omit, ...cardData } = card;
    return {
      exportedAt: iso(),
      note: 'Datenauskunft Morberry Stempelkarte. Es werden keine Namen, E-Mail-Adressen oder Telefonnummern gespeichert.',
      card: cardData,
      transactions: db.transactions.filter((t) => t.cardId === cardId),
      rewards: db.rewards.filter((r) => r.cardId === cardId),
      wallet: walletStatus ? walletStatus(card) : null,
    };
  }

  function deleteCustomer(cardId, { onDelete } = {}) {
    const card = getCard(cardId);
    onDelete?.(card);
    tokenIndex.delete(card.tokenHash);
    delete db.cards[cardId];
    const before = db.transactions.length;
    db.transactions = db.transactions.filter((t) => t.cardId !== cardId);
    db.rewards = db.rewards.filter((r) => r.cardId !== cardId);
    store.save();
    return { deleted: true, transactionsRemoved: before - db.transactions.length };
  }

  /* ---------------- housekeeping ---------------- */
  function prune() {
    for (const [nonce, exp] of Object.entries(db.usedScanNonces)) if (exp < now()) delete db.usedScanNonces[nonce];
    for (const [k, v] of Object.entries(db.idempotency)) if (now() - v.at > IDEMPOTENCY_TTL_MS) delete db.idempotency[k];
  }

  return {
    cardView,
    cardByToken,
    getCard,
    createCard,
    stamp,
    redeem,
    voidTransaction,
    revokeQr,
    search,
    customerDetail,
    recentTransactions,
    stats,
    exportCustomer,
    deleteCustomer,
    activePromotion,
    prune,
  };
}
