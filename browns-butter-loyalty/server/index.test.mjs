// Run with: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const STAFF = 'test-staff-key-0123456789';
const tmp = mkdtempSync(join(tmpdir(), 'bb-loyalty-'));
const dataFile = join(tmp, 'cards.json');
let proc;
let base;

function start(env = {}, port = 18787) {
  return new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [join(here, 'index.mjs')], {
      env: { ...process.env, PORT: String(port), DATA_FILE: dataFile, STATIC_DIR: join(tmp, 'no-dist'), STAFF_API_KEY: STAFF, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.stdout.on('data', (d) => String(d).includes('loyalty API') && resolve(p));
    p.on('exit', (code) => reject(Object.assign(new Error(`server exited (${code}): ${err}`), { code, stderr: err })));
  });
}
const api = (path, init) => fetch(base + path, init);
const staff = (path, method = 'POST', key = STAFF) => api(path, { method, headers: { 'X-Staff-Key': key } });
async function newCard() {
  const res = await api('/api/loyalty/cards', { method: 'POST' });
  assert.equal(res.status, 201);
  return res.json();
}
const readCard = async (token) => (await api('/api/loyalty/card', { headers: { Authorization: `Bearer ${token}` } })).json();

before(async () => {
  proc = await start();
  base = 'http://127.0.0.1:18787';
});
after(() => {
  proc?.kill();
  rmSync(tmp, { recursive: true, force: true });
});

test('a new card starts with 1 of 10 stamps', async () => {
  const { cardId, token } = await newCard();
  assert.match(cardId, /^\d{8}$/);
  const card = await readCard(token);
  assert.equal(card.stamps, 1);
  assert.equal(card.totalStamps, 10);
  assert.equal(card.walletPass.available, false);
  assert.equal(typeof card.reward.title, 'string');
});

test('reading a card needs a valid token', async () => {
  assert.equal((await api('/api/loyalty/card')).status, 401);
  assert.equal((await api('/api/loyalty/card', { headers: { Authorization: 'Bearer ' + 'x'.repeat(43) } })).status, 401);
});

test('customers cannot add stamps', async () => {
  const { cardId, token } = await newCard();
  const asCustomer = await api(`/api/staff/cards/${cardId}/stamps`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  assert.equal(asCustomer.status, 403);
  // the card token is not a staff key either
  assert.equal((await staff(`/api/staff/cards/${cardId}/stamps`, 'POST', token)).status, 403);
  assert.equal((await readCard(token)).stamps, 1);
});

test('staff can stamp up to the limit, then redeem', async () => {
  const { cardId, token } = await newCard();
  assert.equal((await staff(`/api/staff/cards/${cardId}/redeem`)).status, 409); // locked
  for (let i = 2; i <= 10; i++) {
    const res = await staff(`/api/staff/cards/${cardId}/stamps`);
    assert.equal(res.status, 200);
    assert.equal((await res.json()).stamps, i);
  }
  assert.equal((await staff(`/api/staff/cards/${cardId}/stamps`)).status, 409); // full
  assert.equal((await readCard(token)).stamps, 10);
  const redeemed = await staff(`/api/staff/cards/${cardId}/redeem`);
  assert.equal(redeemed.status, 200);
  assert.equal((await redeemed.json()).stamps, 0);
});

test('unknown cards and wrong methods are rejected', async () => {
  assert.equal((await staff('/api/staff/cards/00000000/stamps')).status, 404);
  const { cardId } = await newCard();
  assert.equal((await staff(`/api/staff/cards/${cardId}/stamps`, 'GET')).status, 405);
  assert.equal((await api('/api/loyalty/cards')).status, 405);
});

test('tokens are stored hashed and the wallet pass is not faked', async () => {
  const { token } = await newCard();
  assert.ok(!readFileSync(dataFile, 'utf8').includes(token));
  assert.equal((await api('/api/wallet/pass')).status, 501);
});

test('data survives a restart', async () => {
  const { cardId, token } = await newCard();
  await staff(`/api/staff/cards/${cardId}/stamps`);
  proc.removeAllListeners('exit');
  proc.kill();
  await new Promise((r) => proc.once('close', r));
  proc = await start();
  assert.equal((await readCard(token)).stamps, 2);
});

test('repeated wrong staff keys get locked out', async () => {
  const p = await start({ DATA_FILE: join(tmp, 'other.json') }, 18788);
  try {
    let last;
    for (let i = 0; i < 11; i++) last = await fetch('http://127.0.0.1:18788/api/staff/cards/12345678', { headers: { 'X-Staff-Key': 'wrong-key' } });
    assert.equal(last.status, 429);
    assert.ok(last.headers.get('retry-after'));
  } finally {
    p.removeAllListeners('exit');
    p.kill();
  }
});

test('a corrupt data file stops the server instead of wiping it', async () => {
  const bad = join(tmp, 'corrupt.json');
  writeFileSync(bad, '{ not json');
  await assert.rejects(start({ DATA_FILE: bad }, 18789), (err) => err.code === 1);
  assert.equal(readFileSync(bad, 'utf8'), '{ not json');
});
