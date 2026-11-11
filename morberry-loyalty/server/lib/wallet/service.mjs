/**
 * Apple Wallet integration:
 *  - issues one signed store-card pass per member (serial number ≠ member number)
 *  - implements the PassKit web service (device registration, changed serials, latest pass, log)
 *  - sends APNs pushes only after a change has been committed to storage
 *
 * Reference: Apple "Wallet Passes" / "Adding a Web Service to Update Passes".
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bowls, progress, walletStatus } from '../../../shared/messages.js';
import { HttpError, hmac, randomToken, safeEqual } from '../util.mjs';
import { readJson, send } from '../http.mjs';
import { buildPkpass } from './pkpass.mjs';

const MAX_DEVICES_PER_PASS = 10;
const DOWNLOAD_TTL_S = 120;

export function createWallet({ store, now, qr, config, sender, log = console }) {
  const { db } = store;
  const enabled = !!config?.signer;
  const imageCache = new Map();

  const authToken = (serial) => hmac(config.authSecret, `apple-pass|${serial}`, 24);

  function readImage(name) {
    if (!imageCache.has(name)) {
      const file = join(config.assetsDir, name);
      imageCache.set(name, existsSync(file) ? readFileSync(file) : null);
    }
    return imageCache.get(name);
  }

  function info() {
    return { available: enabled };
  }

  function status(card) {
    const serial = card.walletSerial;
    const pass = serial ? db.walletPasses[serial] : null;
    return {
      enabled,
      passIssued: !!pass,
      lastDownloadedAt: pass?.lastDownloadedAt ?? null,
      registeredDevices: serial ? Object.values(db.walletRegistrations).filter((r) => r.serial === serial).length : 0,
    };
  }

  function ensurePass(card) {
    if (card.walletSerial && db.walletPasses[card.walletSerial]) return db.walletPasses[card.walletSerial];
    let serial;
    do serial = randomToken(15);
    while (db.walletPasses[serial]);
    db.walletPasses[serial] = { serial, cardId: card.cardId, createdAt: now(), updatedAt: now(), lastDownloadedAt: null };
    card.walletSerial = serial;
    store.save();
    return db.walletPasses[serial];
  }

  function passJson(card, serial) {
    const p = progress(card.stamps, card.target);
    const member = `${card.cardId.slice(0, 4)} ${card.cardId.slice(4)}`;
    const json = {
      formatVersion: 1,
      passTypeIdentifier: config.passTypeId,
      teamIdentifier: config.teamId,
      serialNumber: serial,
      organizationName: 'Morberry',
      description: 'Morberry Stempelkarte',
      foregroundColor: 'rgb(253, 250, 255)',
      backgroundColor: 'rgb(43, 26, 61)',
      labelColor: 'rgb(214, 190, 236)',
      sharingProhibited: true,
      webServiceURL: `${config.publicBaseUrl}/wallet`,
      authenticationToken: authToken(serial),
      barcodes: [{ format: 'PKBarcodeFormatQR', message: qr.walletCode(card.cardId, card.qrVersion), messageEncoding: 'iso-8859-1', altText: `Nr. ${member}` }],
      storeCard: {
        headerFields: [{ key: 'stamps', label: 'STEMPEL', value: `${p.stamps} / ${p.target}` }],
        secondaryFields: [
          { key: 'reward', label: 'BELOHNUNG', value: p.complete ? 'Bereit zum Einlösen' : `Gratis-Bowl ab ${p.target}` },
          { key: 'remaining', label: 'NOCH', value: p.complete ? '–' : bowls(p.remaining), textAlignment: 'PKTextAlignmentRight' },
        ],
        auxiliaryFields: [
          { key: 'member', label: 'MITGLIED', value: member },
          { key: 'round', label: 'RUNDE', value: card.round, textAlignment: 'PKTextAlignmentRight' },
        ],
        backFields: [
          // The only field with a changeMessage → exactly one notification per confirmed change.
          { key: 'news', label: 'Neuigkeiten', value: walletStatus({ stamps: p.stamps, target: p.target, round: card.round, lastEvent: card.lastEvent }), changeMessage: '%@' },
          { key: 'how', label: 'So funktioniert’s', value: `Zeig diesen Pass an der Kasse. Pro Bowl gibt es einen Stempel – bei ${p.target} Stempeln geht deine nächste Bowl auf uns.` },
          { key: 'reward-info', label: 'Deine Belohnung', value: db.settings.reward.description || db.settings.reward.title },
          { key: 'store', label: 'Store', value: config.storeAddress },
          { key: 'privacy', label: 'Datenschutz', value: 'Gespeichert werden nur deine Mitgliedsnummer und deine Stempel – kein Name, keine E-Mail-Adresse.' },
        ],
      },
    };
    if (config.location) json.locations = [{ ...config.location, relevantText: 'Lust auf Açaí? Zeig deine Morberry Karte.' }];
    return json;
  }

  function images(card) {
    const out = {};
    for (const base of ['icon', 'logo']) {
      for (const suffix of ['', '@2x', '@3x']) {
        const img = readImage(`${base}${suffix}.png`);
        if (img) out[`${base}${suffix}.png`] = img;
      }
    }
    const p = progress(card.stamps, card.target);
    for (const suffix of ['', '@2x', '@3x']) {
      const img = readImage(`strip-${p.target}-${p.stamps}${suffix}.png`);
      if (img) out[`strip${suffix}.png`] = img;
    }
    return out;
  }

  function render(card) {
    if (!enabled) throw new HttpError(503, 'wallet_not_configured');
    const pass = ensurePass(card);
    return { buffer: buildPkpass({ passJson: passJson(card, pass.serial), images: images(card), signer: config.signer }), pass };
  }

  /* ---- one-time download links (customer → Safari → Wallet) ---- */
  function downloadLink(card) {
    if (!enabled) throw new HttpError(503, 'wallet_not_configured');
    const exp = Math.floor(now() / 1000) + DOWNLOAD_TTL_S;
    const payload = `${card.cardId}.${exp}`;
    return `/api/wallet/download/${payload}.${hmac(config.authSecret, `dl|${payload}`, 16)}`;
  }

  function download(res, token) {
    const m = /^(\d{8})\.(\d{10})\.([A-Za-z0-9_-]{22})$/.exec(token);
    if (!m || !safeEqual(m[3], hmac(config.authSecret, `dl|${m[1]}.${m[2]}`, 16))) throw new HttpError(404, 'not_found');
    if (Number(m[2]) * 1000 < now()) throw new HttpError(410, 'link_expired');
    const card = db.cards[m[1]];
    if (!card) throw new HttpError(404, 'not_found');
    const { buffer, pass } = render(card);
    pass.lastDownloadedAt = new Date(now()).toISOString();
    store.save();
    res.writeHead(200, {
      'Content-Type': 'application/vnd.apple.pkpass',
      'Content-Disposition': 'attachment; filename="morberry.pkpass"',
      'Content-Length': buffer.length,
      'Cache-Control': 'no-store',
      'Last-Modified': new Date(pass.updatedAt).toUTCString(),
    });
    res.end(buffer);
  }

  /* ---- updates ---- */
  function markUpdated(card) {
    const pass = card.walletSerial && db.walletPasses[card.walletSerial];
    if (!pass) return false;
    pass.updatedAt = Math.max(now(), pass.updatedAt + 1);
    store.save();
    return true;
  }

  async function push(card) {
    if (!enabled || !sender || !card.walletSerial) return { sent: 0 };
    const regs = Object.entries(db.walletRegistrations).filter(([, r]) => r.serial === card.walletSerial);
    const tokens = [...new Set(regs.map(([, r]) => r.pushToken))];
    let sent = 0;
    for (const token of tokens) {
      const result = await sender.send(token);
      if (result.status === 200) sent++;
      else if (result.status === 410 || result.reason === 'BadDeviceToken' || result.reason === 'Unregistered') {
        for (const [k, r] of regs) if (r.pushToken === token) delete db.walletRegistrations[k];
        store.save();
      } else log.warn?.(`APNs push failed (${result.status} ${result.reason ?? ''})`);
    }
    return { sent };
  }

  function forgetCard(card) {
    if (!card.walletSerial) return;
    delete db.walletPasses[card.walletSerial];
    for (const [k, r] of Object.entries(db.walletRegistrations)) if (r.serial === card.walletSerial) delete db.walletRegistrations[k];
  }

  /* ---- PassKit web service ---- */
  function authorize(req, serial) {
    const m = /^ApplePass ([A-Za-z0-9_-]{16,128})$/.exec(String(req.headers.authorization ?? ''));
    const pass = db.walletPasses[serial];
    if (!m || !pass || !safeEqual(m[1], authToken(serial))) throw new HttpError(401, 'unauthorized');
    return pass;
  }

  async function handle(req, res, url) {
    if (!enabled) throw new HttpError(404, 'not_found');
    const path = url.pathname;
    let m;

    if ((m = /^\/wallet\/v1\/devices\/([A-Za-z0-9_-]{1,128})\/registrations\/([A-Za-z0-9.-]{1,128})\/([A-Za-z0-9_-]{1,64})$/.exec(path))) {
      const [, device, passType, serial] = m;
      if (passType !== config.passTypeId) throw new HttpError(404, 'not_found');
      authorize(req, serial);
      const key = `${device}|${serial}`;
      if (req.method === 'POST') {
        const body = await readJson(req);
        if (typeof body.pushToken !== 'string' || !/^[0-9a-fA-F]{32,200}$/.test(body.pushToken)) throw new HttpError(400, 'invalid_push_token');
        const existing = db.walletRegistrations[key];
        if (!existing && Object.values(db.walletRegistrations).filter((r) => r.serial === serial).length >= MAX_DEVICES_PER_PASS) throw new HttpError(429, 'too_many_devices');
        db.walletRegistrations[key] = { device, serial, pushToken: body.pushToken, createdAt: existing?.createdAt ?? now() };
        store.save();
        return send(res, existing ? 200 : 201, {});
      }
      if (req.method === 'DELETE') {
        delete db.walletRegistrations[key];
        store.save();
        return send(res, 200, {});
      }
      throw new HttpError(405, 'method_not_allowed');
    }

    if ((m = /^\/wallet\/v1\/devices\/([A-Za-z0-9_-]{1,128})\/registrations\/([A-Za-z0-9.-]{1,128})$/.exec(path)) && req.method === 'GET') {
      const [, device, passType] = m;
      if (passType !== config.passTypeId) throw new HttpError(404, 'not_found');
      const since = Number(url.searchParams.get('passesUpdatedSince') ?? 0) || 0;
      const passes = Object.values(db.walletRegistrations)
        .filter((r) => r.device === device)
        .map((r) => db.walletPasses[r.serial])
        .filter((p) => p && p.updatedAt > since);
      if (passes.length === 0) return send(res, 204, null);
      return send(res, 200, { serialNumbers: [...new Set(passes.map((p) => p.serial))], lastUpdated: String(Math.max(...passes.map((p) => p.updatedAt))) });
    }

    if ((m = /^\/wallet\/v1\/passes\/([A-Za-z0-9.-]{1,128})\/([A-Za-z0-9_-]{1,64})$/.exec(path)) && req.method === 'GET') {
      const [, passType, serial] = m;
      if (passType !== config.passTypeId) throw new HttpError(404, 'not_found');
      const pass = authorize(req, serial);
      const card = db.cards[pass.cardId];
      if (!card) throw new HttpError(404, 'not_found');
      const since = Date.parse(String(req.headers['if-modified-since'] ?? ''));
      if (Number.isFinite(since) && Math.floor(pass.updatedAt / 1000) * 1000 <= since) {
        res.writeHead(304);
        return res.end();
      }
      const { buffer } = render(card);
      res.writeHead(200, {
        'Content-Type': 'application/vnd.apple.pkpass',
        'Content-Length': buffer.length,
        'Last-Modified': new Date(pass.updatedAt).toUTCString(),
        'Cache-Control': 'no-store',
      });
      return res.end(buffer);
    }

    if (path === '/wallet/v1/log' && req.method === 'POST') {
      const body = await readJson(req, { limit: 64 * 1024 });
      for (const line of (Array.isArray(body.logs) ? body.logs : []).slice(0, 20)) log.info?.(`[wallet device log] ${String(line).slice(0, 500)}`);
      return send(res, 200, {});
    }

    throw new HttpError(404, 'not_found');
  }

  return { enabled, info, status, ensurePass, passJson, render, downloadLink, download, markUpdated, push, forgetCard, handle };
}
