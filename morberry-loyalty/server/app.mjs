/**
 * Morberry loyalty server — wiring and HTTP routes.
 *
 * Customer (Authorization: Bearer <card token>, read-only + own data):
 *   GET  /api/config                    public program info
 *   POST /api/loyalty/cards             register a card  { acceptPrivacy: true }
 *   GET  /api/loyalty/card              own card
 *   GET  /api/loyalty/card/qr           short-lived signed QR code
 *   GET  /api/loyalty/card/events       live updates (SSE)
 *   GET  /api/loyalty/card/export       GDPR export
 *   DELETE /api/loyalty/card            GDPR delete
 *   POST /api/wallet/pass-link          one-time .pkpass download link
 *   GET  /api/wallet/download/:token    signed .pkpass
 *
 * Staff (session cookie + X-Requested-With: morberry):
 *   POST /api/auth/login | /api/auth/logout, GET /api/auth/me
 *   POST /api/staff/scan                 { code }
 *   GET  /api/staff/cards?q=             search by member number
 *   GET  /api/staff/cards/:id
 *   POST /api/staff/cards/:id/stamps     { quantity, scanCode?, idempotencyKey, confirmDuplicate? }
 *   POST /api/staff/cards/:id/redeem     { idempotencyKey }
 *   POST /api/staff/transactions/:id/void
 *   GET  /api/staff/transactions         own recent actions
 *
 * Admin (role admin):
 *   GET /api/admin/stats, GET|PUT /api/admin/settings, GET /api/admin/audit,
 *   GET|POST /api/admin/users, PATCH /api/admin/users/:name,
 *   GET /api/admin/customers/:id/export, DELETE /api/admin/customers/:id, POST /api/admin/customers/:id/revoke-qr
 *
 * Apple Wallet web service: /wallet/v1/...
 */
import { readFileSync } from 'node:fs';
import { clearedSessionCookie, createAuth, generatePassword, publicUser, ROLES, sessionCookie, validateUsername } from './lib/auth.mjs';
import { createEvents } from './lib/events.mjs';
import { clientIp, limiter, readJson, send, sendError, serveStatic } from './lib/http.mjs';
import { createLoyalty } from './lib/loyalty.mjs';
import { createQr } from './lib/qr.mjs';
import { diffSettings, validateSettings } from './lib/settings.mjs';
import { openStore } from './lib/store.mjs';
import { HttpError, randomId } from './lib/util.mjs';
import { createApnsSender } from './lib/wallet/apns.mjs';
import { createWallet } from './lib/wallet/service.mjs';

const AUDIT_MAX = 20_000;

export async function createApp({ config, now = Date.now, pushSender, log = console }) {
  let defaults = {};
  try {
    defaults = JSON.parse(readFileSync(config.defaultsFile, 'utf8'));
  } catch {
    /* optional */
  }
  const store = openStore(config.dataFile, { defaults, log });
  const { db } = store;

  if (config.demoMode && Object.keys(db.cards).length === 0 && db.settings.welcomeStamps === 0) {
    db.settings.welcomeStamps = 1; // demo: new cards start at 1 / 10
    store.save();
  }

  const qr = createQr({ secret: config.qrSecret, now, ttlSeconds: config.qrTtlSeconds });
  const sender =
    pushSender ??
    (config.wallet
      ? createApnsSender({ certPem: config.wallet.certPem, keyPem: config.wallet.keyPem, keyPassphrase: config.wallet.keyPassphrase, topic: config.wallet.passTypeId, host: config.wallet.apnsHost, log })
      : null);
  const wallet = createWallet({ store, now, qr, config: config.wallet, sender, log });
  const events = createEvents();
  const loyalty = createLoyalty({
    store,
    now,
    qr,
    walletInfo: () => wallet.info(),
    onCardChanged: (card, kind) => {
      // Called only after the change has been saved.
      events.publish(card.cardId, 'card', { kind, card: loyalty.cardView(card) });
      if (wallet.markUpdated(card)) wallet.push(card).catch((err) => log.warn?.(`Wallet push failed: ${err.message}`));
    },
  });
  const auth = createAuth({ store, now });

  function audit(actor, action, target = null, details = null) {
    db.audit.push({ id: randomId('au'), at: new Date(now()).toISOString(), actor, action, target, ...(details ? { details } : {}) });
    if (db.audit.length > AUDIT_MAX) db.audit.splice(0, db.audit.length - AUDIT_MAX);
  }

  if (config.adminBootstrap && Object.keys(db.users).length === 0) {
    await auth.createUser({ username: config.adminBootstrap.username.toLowerCase(), password: config.adminBootstrap.password, role: 'admin' });
    audit('system', 'user.bootstrap_admin', config.adminBootstrap.username.toLowerCase());
    store.save();
    log.info?.(`Created admin account "${config.adminBootstrap.username.toLowerCase()}" from ADMIN_USERNAME/ADMIN_PASSWORD.`);
  }

  /* ---------------- rate limits ---------------- */
  const limits = {
    register: limiter(10, 60_000, now),
    customer: limiter(240, 60_000, now),
    loginIp: limiter(10, 15 * 60_000, now),
    loginUser: limiter(5, 15 * 60_000, now),
    staff: limiter(240, 60_000, now),
    wallet: limiter(120, 60_000, now),
  };

  /* ---------------- helpers ---------------- */
  function customerCard(req) {
    const m = /^Bearer\s+(\S+)$/.exec(String(req.headers.authorization ?? ''));
    const card = m ? loyalty.cardByToken(m[1]) : null;
    if (!card) throw new HttpError(401, 'unauthorized');
    return card;
  }

  function requireUser(req, role = 'staff') {
    const s = auth.sessionFrom(req);
    if (!s) throw new HttpError(401, 'login_required');
    if (role === 'admin' && s.user.role !== 'admin') throw new HttpError(403, 'forbidden');
    limits.staff.take(`u:${s.user.username}`);
    return s.user;
  }

  /** CSRF defence for cookie-authenticated routes: custom header + same-origin check. */
  function checkCsrf(req) {
    if (req.method === 'GET' || req.method === 'HEAD') return;
    if (req.headers['x-requested-with'] !== 'morberry') throw new HttpError(403, 'csrf_check_failed');
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) throw new HttpError(403, 'csrf_check_failed');
  }

  const walletStatus = (card) => wallet.status(card);

  /* ---------------- routes ---------------- */
  async function route(req, res, url, ip) {
    const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
    const method = req.method;
    let m;

    if (path.startsWith('/wallet/')) {
      limits.wallet.take(ip);
      return wallet.handle(req, res, url);
    }

    if (!path.startsWith('/api/')) {
      if ((method === 'GET' || method === 'HEAD') && serveStatic(req, res, path, config.staticDir)) return;
      throw new HttpError(404, 'not_found');
    }

    if (path === '/api/health') return send(res, 200, { ok: true });

    if (path === '/api/config' && method === 'GET') {
      const s = db.settings;
      return send(res, 200, {
        stampsPerReward: s.stampsPerReward,
        reward: { title: s.reward.title, description: s.reward.description },
        walletEnabled: wallet.enabled,
        demoMode: config.demoMode,
        promotion: loyalty.activePromotion() ? { name: loyalty.activePromotion().name, multiplier: loyalty.activePromotion().multiplier } : null,
      });
    }

    /* ---- customer ---- */
    if (path === '/api/loyalty/cards') {
      if (method !== 'POST') throw new HttpError(405, 'method_not_allowed');
      limits.register.take(ip);
      const body = await readJson(req);
      if (body.acceptPrivacy !== true) throw new HttpError(400, 'privacy_not_accepted');
      return send(res, 201, loyalty.createCard());
    }

    if (path.startsWith('/api/loyalty/card')) {
      limits.customer.take(ip);
      const card = customerCard(req);
      if (path === '/api/loyalty/card' && method === 'GET') return send(res, 200, loyalty.cardView(card));
      if (path === '/api/loyalty/card/qr' && method === 'GET') return send(res, 200, qr.issueRotating(card.cardId));
      if (path === '/api/loyalty/card/events' && method === 'GET') return events.subscribe(card.cardId, req, res, { kind: 'snapshot', card: loyalty.cardView(card) });
      if (path === '/api/loyalty/card/export' && method === 'GET') {
        audit(`card:${card.cardId}`, 'customer.self_export', card.cardId);
        store.save();
        return send(res, 200, loyalty.exportCustomer(card.cardId, { walletStatus }), { 'Content-Disposition': 'attachment; filename="morberry-daten.json"' });
      }
      if (path === '/api/loyalty/card' && method === 'DELETE') {
        events.disconnect(card.cardId);
        const result = loyalty.deleteCustomer(card.cardId, { onDelete: (c) => wallet.forgetCard(c) });
        audit(`card:${card.cardId}`, 'customer.self_delete', card.cardId);
        store.save();
        return send(res, 200, result);
      }
      throw new HttpError(404, 'not_found');
    }

    if (path === '/api/wallet/pass-link' && method === 'POST') {
      limits.customer.take(ip);
      const card = customerCard(req);
      return send(res, 200, { url: wallet.downloadLink(card) });
    }
    if ((m = /^\/api\/wallet\/download\/([A-Za-z0-9._-]{1,80})$/.exec(path)) && method === 'GET') {
      limits.customer.take(ip);
      return wallet.download(res, m[1]);
    }

    /* ---- auth ---- */
    if (path.startsWith('/api/auth/') || path.startsWith('/api/staff/') || path.startsWith('/api/admin/')) checkCsrf(req);

    if (path === '/api/auth/login' && method === 'POST') {
      const body = await readJson(req);
      const username = typeof body.username === 'string' ? body.username.trim().toLowerCase().slice(0, 32) : '';
      limits.loginIp.check(ip);
      limits.loginUser.check(username);
      const result = await auth.login(username, body.password);
      if (!result) {
        limits.loginIp.hit(ip);
        limits.loginUser.hit(username);
        audit(username || '?', 'auth.login_failed');
        store.save();
        throw new HttpError(401, 'invalid_credentials');
      }
      limits.loginUser.reset(username);
      audit(result.user.username, 'auth.login');
      store.save();
      return send(res, 200, { user: result.user }, { 'Set-Cookie': sessionCookie(result.token, { maxAge: result.maxAge, secure: config.cookieSecure }) });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      const s = auth.sessionFrom(req);
      auth.logout(req);
      if (s) audit(s.user.username, 'auth.logout');
      store.save();
      return send(res, 200, { ok: true }, { 'Set-Cookie': clearedSessionCookie({ secure: config.cookieSecure }) });
    }
    if (path === '/api/auth/me' && method === 'GET') {
      const s = auth.sessionFrom(req);
      if (!s) throw new HttpError(401, 'login_required');
      return send(res, 200, { user: publicUser(s.user), walletEnabled: wallet.enabled });
    }

    /* ---- staff ---- */
    if (path.startsWith('/api/staff/')) {
      const user = requireUser(req, 'staff');

      if (path === '/api/staff/scan' && method === 'POST') {
        const body = await readJson(req);
        const scan = qr.verify(body.code);
        const card = loyalty.getCard(scan.cardId);
        if (scan.kind === 'wallet' && scan.version !== card.qrVersion) throw new HttpError(400, 'qr_revoked');
        if (scan.kind === 'rotating' && db.usedScanNonces[scan.nonce]) throw new HttpError(409, 'qr_already_used');
        return send(res, 200, { ...loyalty.customerDetail(card.cardId, { walletStatus }), scan: { kind: scan.kind, expiresAt: scan.expiresAt ?? null } });
      }
      if (path === '/api/staff/cards' && method === 'GET') return send(res, 200, { results: loyalty.search(url.searchParams.get('q')) });
      if ((m = /^\/api\/staff\/cards\/(\d{8})$/.exec(path)) && method === 'GET') return send(res, 200, loyalty.customerDetail(m[1], { walletStatus }));
      if ((m = /^\/api\/staff\/cards\/(\d{8})\/stamps$/.exec(path)) && method === 'POST') {
        const body = await readJson(req);
        const result = loyalty.stamp({
          cardId: m[1],
          quantity: body.quantity ?? 1,
          scanCode: body.scanCode ?? null,
          actor: user.username,
          idempotencyKey: body.idempotencyKey,
          confirmDuplicate: body.confirmDuplicate === true,
        });
        return send(res, result.status, result.body);
      }
      if ((m = /^\/api\/staff\/cards\/(\d{8})\/redeem$/.exec(path)) && method === 'POST') {
        const body = await readJson(req);
        const result = loyalty.redeem({ cardId: m[1], actor: user.username, idempotencyKey: body.idempotencyKey });
        if (!result.body.replayed) {
          audit(user.username, 'reward.redeem', m[1], { rewardId: result.body.reward.id, round: result.body.reward.round });
          store.save();
        }
        return send(res, result.status, result.body);
      }
      if ((m = /^\/api\/staff\/transactions\/([A-Za-z0-9_-]{4,64})\/void$/.exec(path)) && method === 'POST') {
        const result = loyalty.voidTransaction({ txId: m[1], actor: user.username, role: user.role });
        audit(user.username, 'stamp.void', result.voided.cardId, { transactionId: m[1], amount: result.voided.amount });
        store.save();
        return send(res, 200, result);
      }
      if (path === '/api/staff/transactions' && method === 'GET') {
        const all = url.searchParams.get('all') === '1' && user.role === 'admin';
        return send(res, 200, { transactions: loyalty.recentTransactions({ actor: all ? null : user.username, limit: 30 }), voidWindowMinutes: db.settings.voidWindowMinutes });
      }
      throw new HttpError(404, 'not_found');
    }

    /* ---- admin ---- */
    if (path.startsWith('/api/admin/')) {
      const user = requireUser(req, 'admin');

      if (path === '/api/admin/stats' && method === 'GET') return send(res, 200, loyalty.stats());
      if (path === '/api/admin/settings' && method === 'GET') return send(res, 200, { settings: db.settings });
      if (path === '/api/admin/settings' && method === 'PUT') {
        const body = await readJson(req);
        const next = validateSettings(body.settings ?? body, db.settings);
        const changes = diffSettings(db.settings, next);
        db.settings = next;
        if (Object.keys(changes).length) audit(user.username, 'settings.update', null, changes);
        store.save();
        return send(res, 200, { settings: db.settings, changed: Object.keys(changes) });
      }
      if (path === '/api/admin/audit' && method === 'GET') {
        const limit = Math.min(500, Number(url.searchParams.get('limit') ?? 200) || 200);
        return send(res, 200, { entries: db.audit.slice(-limit).reverse() });
      }
      if (path === '/api/admin/users' && method === 'GET') return send(res, 200, { users: Object.values(db.users).map(publicUser) });
      if (path === '/api/admin/users' && method === 'POST') {
        const body = await readJson(req);
        const username = validateUsername(String(body.username ?? '').trim().toLowerCase());
        const role = ROLES.includes(body.role) ? body.role : 'staff';
        const password = generatePassword();
        const created = await auth.createUser({ username, password, role });
        audit(user.username, 'user.create', username, { role });
        store.save();
        return send(res, 201, { user: created, password });
      }
      if ((m = /^\/api\/admin\/users\/([a-z0-9._-]{3,32})$/.exec(path)) && method === 'PATCH') {
        const target = db.users[m[1]];
        if (!target) throw new HttpError(404, 'user_not_found');
        const body = await readJson(req);
        const activeAdmins = Object.values(db.users).filter((u) => u.role === 'admin' && u.active);
        const wouldRemoveAdmin = target.role === 'admin' && ((body.active === false) || (body.role && body.role !== 'admin'));
        if (wouldRemoveAdmin && activeAdmins.length <= 1) throw new HttpError(409, 'last_admin');
        if (target.username === user.username && (body.active === false || (body.role && body.role !== user.role))) throw new HttpError(409, 'cannot_change_self');
        const changes = {};
        if (typeof body.active === 'boolean' && body.active !== target.active) {
          target.active = body.active;
          changes.active = body.active;
          if (!body.active) auth.revokeSessionsOf(target.username);
        }
        if (body.role && ROLES.includes(body.role) && body.role !== target.role) {
          target.role = body.role;
          changes.role = body.role;
          auth.revokeSessionsOf(target.username);
        }
        let password;
        if (body.resetPassword === true) {
          password = generatePassword();
          await auth.setPassword(target.username, password);
          changes.passwordReset = true;
        }
        audit(user.username, 'user.update', target.username, changes);
        store.save();
        return send(res, 200, { user: publicUser(target), ...(password ? { password } : {}) });
      }
      if ((m = /^\/api\/admin\/customers\/(\d{8})\/export$/.exec(path)) && method === 'GET') {
        const data = loyalty.exportCustomer(m[1], { walletStatus });
        audit(user.username, 'customer.export', m[1]);
        store.save();
        return send(res, 200, data, { 'Content-Disposition': `attachment; filename="morberry-kunde-${m[1]}.json"` });
      }
      if ((m = /^\/api\/admin\/customers\/(\d{8})$/.exec(path)) && method === 'DELETE') {
        events.disconnect(m[1]);
        const result = loyalty.deleteCustomer(m[1], { onDelete: (c) => wallet.forgetCard(c) });
        audit(user.username, 'customer.delete', m[1]);
        store.save();
        return send(res, 200, result);
      }
      if ((m = /^\/api\/admin\/customers\/(\d{8})\/revoke-qr$/.exec(path)) && method === 'POST') {
        const card = loyalty.revokeQr(m[1]);
        audit(user.username, 'customer.revoke_qr', m[1]);
        store.save();
        return send(res, 200, { card });
      }
      throw new HttpError(404, 'not_found');
    }

    throw new HttpError(404, 'not_found');
  }

  async function handler(req, res) {
    let url;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch {
      return send(res, 400, { error: 'bad_request' });
    }
    try {
      await route(req, res, url, clientIp(req, config.trustProxy));
    } catch (err) {
      sendError(res, err, log);
    }
  }

  const housekeeping = setInterval(() => {
    auth.prune();
    loyalty.prune();
    store.save();
  }, 10 * 60_000);
  housekeeping.unref();

  function close() {
    clearInterval(housekeeping);
    events.closeAll();
    sender?.close?.();
  }

  return { handler, store, db, loyalty, auth, wallet, qr, events, audit, close };
}
