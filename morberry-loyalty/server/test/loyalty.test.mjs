// npm test — registration, stamping, duplicates, rewards, rounds, QR, roles, GDPR, settings, migration.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bowls, progress, remainingHeadline, stampToast, walletStatus } from '../../shared/messages.js';
import { createApp } from '../app.mjs';
import { setup, silentLog, serverDir } from './helpers.mjs';

const advance = (env, seconds) => (env.clock.t += seconds * 1000);

test('progress calculation and customer texts', () => {
  assert.deepEqual(progress(3, 10), { stamps: 3, target: 10, remaining: 7, percent: 30, complete: false });
  assert.deepEqual(progress(12, 10).stamps, 10);
  assert.equal(progress(-1, 10).stamps, 0);
  assert.equal(progress(10, 10).complete, true);
  assert.equal(bowls(1), '1 Bowl');
  assert.equal(remainingHeadline(6, 10), 'Nur noch 4 Bowls bis zu deiner Gratis-Bowl!');
  assert.equal(remainingHeadline(10, 10), 'Deine Gratis-Bowl wartet auf dich!');
  assert.deepEqual(stampToast(2, 10), { title: 'Yay! Dein neuer Stempel ist da.', body: '2 von 10 – nur noch 8 Bowls bis zu deiner Gratis-Bowl!' });
  assert.equal(walletStatus({ stamps: 3, target: 10, round: 1 }), 'Ein neuer Stempel ist da! Du bist jetzt bei 3 von 10.');
  assert.equal(walletStatus({ stamps: 8, target: 10, round: 1 }), 'Nur noch 2 Bowls bis zu deiner Belohnung!');
  assert.equal(walletStatus({ stamps: 10, target: 10, round: 1 }), 'Geschafft! Deine Gratis-Bowl wartet auf dich.');
  assert.equal(walletStatus({ stamps: 0, target: 10, round: 2, lastEvent: 'redeem' }), 'Deine Belohnung wurde erfolgreich eingelöst.');
});

test('registration needs the privacy notice and starts at 0 by default', async () => {
  const env = await setup();
  try {
    const refused = await env.api('/api/loyalty/cards', env.json('POST', {}));
    assert.equal(refused.status, 400);
    const { cardId, token } = await env.register();
    assert.match(cardId, /^\d{8}$/);
    const card = await env.customer(token).card();
    assert.equal(card.stamps, 0);
    assert.equal(card.totalStamps, 10);
    assert.equal(card.round, 1);
    assert.equal(card.rewardStatus, 'collecting');
    assert.equal(card.walletPass.available, false);
    assert.equal(readFileSync(env.config.dataFile, 'utf8').includes(token), false, 'token must be stored hashed');
  } finally {
    await env.close();
  }
});

test('demo mode gives the welcome stamp (1 / 10)', async () => {
  const env = await setup({ demo: true });
  try {
    const { token } = await env.register();
    assert.equal((await env.customer(token).card()).stamps, 1);
  } finally {
    await env.close();
  }
});

test('customers cannot stamp, read other routes or reach staff APIs', async () => {
  const env = await setup();
  try {
    const { cardId, token } = await env.register();
    const c = env.customer(token);
    assert.equal((await c.send('POST', `/api/staff/cards/${cardId}/stamps`, { quantity: 1 })).status, 403); // no CSRF header
    const withHeader = await env.api(`/api/staff/cards/${cardId}/stamps`, env.json('POST', { quantity: 1 }, { Authorization: `Bearer ${token}`, 'X-Requested-With': 'morberry' }));
    assert.equal(withHeader.status, 401);
    assert.equal((await env.api('/api/loyalty/card')).status, 401);
    assert.equal((await c.card()).stamps, 0);
  } finally {
    await env.close();
  }
});

test('staff authentication, CSRF and role checks', async () => {
  const env = await setup();
  try {
    const bad = await env.login('admin', 'wrong-password-123');
    assert.equal(bad.res.status, 401);
    const { res, client: admin } = await env.login();
    assert.equal(res.status, 200);
    const setCookie = res.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);

    // CSRF: same cookie without the custom header is refused
    const noHeader = await env.api('/api/admin/users', env.json('POST', { username: 'anna' }, { Cookie: admin.cookie }));
    assert.equal(noHeader.status, 403);
    const crossOrigin = await env.api('/api/admin/users', env.json('POST', { username: 'anna' }, { Cookie: admin.cookie, 'X-Requested-With': 'morberry', Origin: 'https://evil.example' }));
    assert.equal(crossOrigin.status, 403);

    const created = await admin.send('POST', '/api/admin/users', { username: 'anna', role: 'staff' });
    assert.equal(created.status, 201);
    const { password } = await created.json();
    assert.ok(password.length >= 16);

    const { client: anna } = await env.login('anna', password);
    assert.equal((await anna.get('/api/admin/stats')).status, 403);
    assert.equal((await anna.get('/api/staff/transactions')).status, 200);

    // deactivating revokes existing sessions
    await admin.send('PATCH', '/api/admin/users/anna', { active: false });
    assert.equal((await anna.get('/api/staff/transactions')).status, 401);
    // the last admin cannot lock themselves out
    assert.equal((await admin.send('PATCH', '/api/admin/users/admin', { active: false })).status, 409);
  } finally {
    await env.close();
  }
});

test('login is rate limited per username', async () => {
  const env = await setup();
  try {
    let last;
    for (let i = 0; i < 6; i++) last = await env.login('admin', `wrong-password-${i}xx`);
    assert.equal(last.res.status, 429);
    assert.ok(last.res.headers.get('retry-after'));
  } finally {
    await env.close();
  }
});

test('state transitions 0 → 1 → 9 → 10 → redeemed → new round', async () => {
  const env = await setup();
  try {
    const { cardId, token } = await env.register();
    const { client: staff } = await env.login();
    const c = env.customer(token);
    assert.equal((await c.card()).stamps, 0);

    let res = await staff.stamp(cardId);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).card.stamps, 1);

    for (let i = 2; i <= 9; i++) {
      advance(env, 120);
      res = await staff.stamp(cardId);
      assert.equal(res.status, 200, `stamp ${i}`);
    }
    let card = await c.card();
    assert.equal(card.stamps, 9);
    assert.equal(card.rewardStatus, 'collecting');
    assert.equal((await staff.redeem(cardId)).status, 409, 'cannot redeem before 10');

    advance(env, 120);
    res = await staff.stamp(cardId);
    const body = await res.json();
    assert.equal(body.unlocked, true);
    card = await c.card();
    assert.equal(card.stamps, 10);
    assert.equal(card.rewardStatus, 'ready');

    advance(env, 120);
    const over = await staff.stamp(cardId);
    assert.equal(over.status, 409);
    assert.equal((await over.json()).error, 'reward_ready');

    const redeemed = await staff.redeem(cardId);
    assert.equal(redeemed.status, 200);
    card = await c.card();
    assert.equal(card.stamps, 0);
    assert.equal(card.round, 2);
    assert.equal(card.rewardsRedeemed, 1);
    assert.equal(card.lastEvent, 'redeem');

    // a reward can be redeemed only once
    const again = await staff.redeem(cardId);
    assert.equal(again.status, 409);
    assert.equal((await again.json()).error, 'reward_not_ready');

    // new round collects again; the whole history is kept
    advance(env, 120);
    assert.equal((await staff.stamp(cardId)).status, 200);
    const detail = await (await staff.get(`/api/staff/cards/${cardId}`)).json();
    assert.equal(detail.card.stamps, 1);
    assert.equal(detail.card.round, 2);
    assert.equal(detail.transactions.filter((t) => t.type === 'stamp').length, 11);
    assert.equal(detail.transactions.filter((t) => t.type === 'redeem').length, 1);
    assert.equal(detail.rewards.length, 1);
    assert.ok(detail.rewards[0].redeemedAt);
  } finally {
    await env.close();
  }
});

test('double stamps: idempotency keys and the duplicate window', async () => {
  const env = await setup();
  try {
    const { cardId, token } = await env.register();
    const { client: staff } = await env.login();
    const first = await staff.stamp(cardId, { idempotencyKey: 'same-key-001' });
    const firstBody = await first.json();
    const retry = await staff.stamp(cardId, { idempotencyKey: 'same-key-001' });
    const retryBody = await retry.json();
    assert.equal(retry.status, 200);
    assert.equal(retryBody.replayed, true);
    assert.equal(retryBody.transaction.id, firstBody.transaction.id);
    assert.equal((await env.customer(token).card()).stamps, 1, 'a retried request must not add a stamp');

    advance(env, 20);
    const dup = await staff.stamp(cardId);
    assert.equal(dup.status, 409);
    const dupBody = await dup.json();
    assert.equal(dupBody.error, 'possible_duplicate');
    assert.equal(dupBody.secondsAgo, 20);
    const confirmed = await staff.stamp(cardId, { confirmDuplicate: true });
    assert.equal(confirmed.status, 200);
    assert.equal((await env.customer(token).card()).stamps, 2);

    assert.equal((await staff.stamp(cardId, { quantity: 99, confirmDuplicate: true })).status, 400);
  } finally {
    await env.close();
  }
});

test('QR codes: signed, short-lived, single use, never carry a stamp count', async () => {
  const env = await setup();
  try {
    const a = await env.register();
    const b = await env.register();
    const { client: staff } = await env.login();
    const { code, expiresAt } = await (await env.customer(a.token).get('/api/loyalty/card/qr')).json();
    assert.match(code, /^MB1\.\d{8}\.\d+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    assert.ok(expiresAt > env.clock.t);
    assert.ok(!/stamps|\/10/.test(code));

    const scan = await staff.send('POST', '/api/staff/scan', { code });
    assert.equal(scan.status, 200);
    assert.equal((await scan.json()).card.cardId, a.cardId);

    assert.equal((await staff.stamp(a.cardId, { scanCode: code })).status, 200);
    advance(env, 70);
    const replay = await staff.stamp(a.cardId, { scanCode: code });
    assert.equal(replay.status, 409);
    assert.equal((await replay.json()).error, 'qr_already_used');

    const mismatch = await staff.stamp(b.cardId, { scanCode: (await (await env.customer(a.token).get('/api/loyalty/card/qr')).json()).code });
    assert.equal((await mismatch.json()).error, 'qr_card_mismatch');

    const tampered = code.replace(a.cardId, b.cardId);
    assert.equal((await (await staff.send('POST', '/api/staff/scan', { code: tampered })).json()).error, 'qr_invalid');

    const fresh = (await (await env.customer(b.token).get('/api/loyalty/card/qr')).json()).code;
    advance(env, 121);
    assert.equal((await (await staff.send('POST', '/api/staff/scan', { code: fresh })).json()).error, 'qr_expired');

    assert.equal((await (await staff.send('POST', '/api/staff/scan', { code: 'MB1.12345678.9999999999.x.y' })).json()).error, 'qr_invalid');
  } finally {
    await env.close();
  }
});

test('voiding a mistaken stamp (own, within the window) also closes an unlocked reward', async () => {
  const env = await setup();
  try {
    const { cardId, token } = await env.register();
    const { client: admin } = await env.login();
    const { password } = await (await admin.send('POST', '/api/admin/users', { username: 'ben', role: 'staff' })).json();
    const { client: ben } = await env.login('ben', password);
    const { password: p2 } = await (await admin.send('POST', '/api/admin/users', { username: 'cleo', role: 'staff' })).json();
    const { client: cleo } = await env.login('cleo', p2);

    await ben.stamp(cardId, { quantity: 5 });
    advance(env, 120);
    const last = await (await ben.stamp(cardId, { quantity: 5 })).json();
    assert.equal(last.unlocked, true);

    assert.equal((await cleo.send('POST', `/api/staff/transactions/${last.transaction.id}/void`)).status, 403);
    const voided = await ben.send('POST', `/api/staff/transactions/${last.transaction.id}/void`);
    assert.equal(voided.status, 200);
    const card = await env.customer(token).card();
    assert.equal(card.stamps, 5);
    assert.equal(card.rewardStatus, 'collecting');
    assert.equal((await ben.redeem(cardId)).status, 409);
    assert.equal((await ben.send('POST', `/api/staff/transactions/${last.transaction.id}/void`)).status, 409);

    const other = await (await ben.stamp(cardId, { confirmDuplicate: true })).json();
    advance(env, 11 * 60);
    assert.equal((await (await ben.send('POST', `/api/staff/transactions/${other.transaction.id}/void`)).json()).error, 'void_window_passed');
  } finally {
    await env.close();
  }
});

test('admin settings: validation, audit, new rounds and promotions', async () => {
  const env = await setup();
  try {
    const { client: admin } = await env.login();
    const { settings } = await (await admin.get('/api/admin/settings')).json();
    assert.equal((await admin.send('PUT', '/api/admin/settings', { ...settings, stampsPerReward: 1 })).status, 400);
    assert.equal((await admin.send('PUT', '/api/admin/settings', { ...settings, welcomeStamps: 10 })).status, 400);

    const { cardId, token } = await env.register();
    const updated = await admin.send('PUT', '/api/admin/settings', {
      ...settings,
      stampsPerReward: 8,
      welcomeStamps: 1,
      reward: { ...settings.reward, title: 'Gratis Smoothie' },
      promotions: [{ name: 'Double Stamp Day', multiplier: 2, startsAt: '2026-11-11T00:00:00Z', endsAt: '2026-11-12T00:00:00Z', active: true }],
    });
    assert.equal(updated.status, 200);
    assert.equal((await env.customer(token).card()).totalStamps, 10, 'running round keeps its target');
    const fresh = await env.register();
    const freshCard = await env.customer(fresh.token).card();
    assert.equal(freshCard.totalStamps, 8);
    assert.equal(freshCard.stamps, 1);
    assert.equal(freshCard.reward.title, 'Gratis Smoothie');

    const doubled = await (await admin.stamp(cardId)).json();
    assert.equal(doubled.transaction.amount, 2);
    assert.equal(doubled.promotion.name, 'Double Stamp Day');
    env.clock.t = Date.parse('2026-11-12T10:00:00Z');
    assert.equal((await admin.get('/api/admin/stats')).status, 401, 'admin sessions expire after 8 h');
    const { client: admin2 } = await env.login();
    assert.equal((await (await admin2.stamp(cardId)).json()).transaction.amount, 1, 'promotion ended');

    const { entries } = await (await admin2.get('/api/admin/audit')).json();
    assert.ok(entries.some((e) => e.action === 'settings.update' && e.details.stampsPerReward.to === 8));

    const stats = await (await admin2.get('/api/admin/stats')).json();
    assert.equal(stats.customers, 2);
    assert.equal(stats.stampsIssued, 3);
    assert.equal(stats.returningCustomers, 1);
  } finally {
    await env.close();
  }
});

test('GDPR: customers can export and delete their own data', async () => {
  const env = await setup();
  try {
    const { cardId, token } = await env.register();
    const { client: staff } = await env.login();
    await staff.stamp(cardId);
    const exp = await (await env.customer(token).get('/api/loyalty/card/export')).json();
    assert.equal(exp.card.cardId, cardId);
    assert.equal(exp.card.tokenHash, undefined);
    assert.equal(exp.transactions.length, 1);

    const del = await env.customer(token).send('DELETE', '/api/loyalty/card');
    assert.equal(del.status, 200);
    assert.equal((await env.api('/api/loyalty/card', { headers: { Authorization: `Bearer ${token}` } })).status, 401);
    assert.equal((await staff.get(`/api/staff/cards/${cardId}`)).status, 404);
    assert.equal(env.app.db.transactions.filter((t) => t.cardId === cardId).length, 0);

    const other = await env.register();
    assert.equal((await staff.send('DELETE', `/api/admin/customers/${other.cardId}`)).status, 200);
    const { entries } = await (await staff.get('/api/admin/audit')).json();
    assert.ok(entries.some((e) => e.action === 'customer.delete'));
    assert.ok(entries.some((e) => e.action === 'customer.self_delete'));
  } finally {
    await env.close();
  }
});

test('live updates reach the customer only after a confirmed stamp (SSE)', async () => {
  const env = await setup();
  try {
    const { cardId, token } = await env.register();
    const { client: staff } = await env.login();
    const ctrl = new AbortController();
    const res = await env.api('/api/loyalty/card/events', { headers: { Authorization: `Bearer ${token}` }, signal: ctrl.signal });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    const readUntil = async (needle) => {
      while (!text.includes(needle)) text += decoder.decode((await reader.read()).value);
    };
    await readUntil('"kind":"snapshot"');
    await staff.stamp(cardId, { quantity: 99 }); // rejected → no event
    await staff.stamp(cardId);
    await readUntil('"kind":"stamp"');
    assert.equal((text.match(/"kind":"stamp"/g) ?? []).length, 1);
    assert.match(text, /"stamps":1/);
    ctrl.abort();
  } finally {
    await env.close();
  }
});

test('prototype data (v1) is migrated without losing stamps or history', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'morberry-migrate-'));
  try {
    const file = join(dir, 'cards.json');
    const v1 = {
      cards: {
        12345678: {
          cardId: '12345678',
          tokenHash: 'a'.repeat(64),
          stamps: 3,
          createdAt: '2026-11-01T10:00:00.000Z',
          updatedAt: '2026-11-03T10:00:00.000Z',
          history: [
            { type: 'welcome', at: '2026-11-01T10:00:00.000Z' },
            { type: 'stamp', at: '2026-11-02T10:00:00.000Z' },
            { type: 'stamp', at: '2026-11-03T10:00:00.000Z' },
          ],
        },
      },
    };
    writeFileSync(file, JSON.stringify(v1));
    const env = await setup({ dataFile: file });
    try {
      const card = env.app.db.cards['12345678'];
      assert.equal(card.stamps, 3);
      assert.equal(card.round, 1);
      assert.equal(env.app.db.transactions.length, 3);
      assert.ok(readdirSync(dir).some((f) => f.includes('v1-backup')));
    } finally {
      await env.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a corrupt data file stops the server instead of wiping it', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'morberry-corrupt-'));
  try {
    const file = join(dir, 'cards.json');
    writeFileSync(file, '{ not json');
    await assert.rejects(
      createApp({ config: { dataFile: file, defaultsFile: join(serverDir, 'config.json'), qrSecret: 'x'.repeat(32), wallet: null }, log: silentLog }),
      /Refusing to start/,
    );
    assert.equal(readFileSync(file, 'utf8'), '{ not json');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
