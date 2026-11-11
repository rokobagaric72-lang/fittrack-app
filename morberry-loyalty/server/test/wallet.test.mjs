// npm test — Apple Wallet: signed .pkpass, PassKit web service, push only after confirmed changes.
// Uses self-signed stand-in certificates; Apple's acceptance of real passes needs the real certificates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setup } from './helpers.mjs';

const hasPython = spawnSync('python3', ['--version']).status === 0;
const hasOpenssl = spawnSync('openssl', ['version']).status === 0;

function unzip(buffer, dir) {
  const file = join(dir, 'pass.pkpass');
  writeFileSync(file, buffer);
  const out = join(dir, 'unzipped');
  mkdirSync(out, { recursive: true });
  execFileSync('python3', ['-I', '-c', 'import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; z.extractall(sys.argv[2]); print("\\n".join(z.namelist()))', file, out]);
  return out;
}

async function downloadPass(env, token) {
  const link = await env.customer(token).send('POST', '/api/wallet/pass-link');
  assert.equal(link.status, 200);
  const { url } = await link.json();
  const res = await env.api(url);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/vnd.apple.pkpass');
  return Buffer.from(await res.arrayBuffer());
}

test('wallet disabled: no fake pass, button reports unavailable', async () => {
  const env = await setup();
  try {
    const { token } = await env.register();
    assert.equal((await env.customer(token).card()).walletPass.available, false);
    assert.equal((await env.customer(token).send('POST', '/api/wallet/pass-link')).status, 503);
    assert.equal((await env.api('/wallet/v1/log', env.json('POST', { logs: [] }))).status, 404);
  } finally {
    await env.close();
  }
});

test('issues a correctly built and signed .pkpass', { skip: !hasPython && 'python3 missing' }, async () => {
  const env = await setup({ wallet: true });
  try {
    const { cardId, token } = await env.register();
    assert.equal((await env.customer(token).card()).walletPass.available, true);
    const dir = unzip(await downloadPass(env, token), env.dir);

    const pass = JSON.parse(readFileSync(join(dir, 'pass.json'), 'utf8'));
    assert.equal(pass.passTypeIdentifier, 'pass.test.morberry');
    assert.equal(pass.teamIdentifier, 'TEAMID1234');
    assert.equal(pass.webServiceURL, 'https://loyalty.example/wallet');
    assert.notEqual(pass.serialNumber, cardId);
    assert.ok(pass.authenticationToken.length >= 16);
    assert.equal(pass.storeCard.headerFields[0].value, '0 / 10');
    const barcode = pass.barcodes[0];
    assert.equal(barcode.format, 'PKBarcodeFormatQR');
    assert.match(barcode.message, /^MBW1\.\d{8}\.1\.[A-Za-z0-9_-]+$/);
    assert.equal(pass.storeCard.backFields.filter((f) => f.changeMessage).length, 1, 'one notification per change');

    const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
    for (const [name, hash] of Object.entries(manifest)) {
      assert.equal(createHash('sha1').update(readFileSync(join(dir, name))).digest('hex'), hash, name);
    }
    assert.ok(manifest['icon.png'] && manifest['icon@2x.png'] && manifest['logo@2x.png'], 'required images present');

    if (hasOpenssl) {
      const r = spawnSync('openssl', ['smime', '-verify', '-binary', '-inform', 'DER', '-in', join(dir, 'signature'), '-content', join(dir, 'manifest.json'), '-CAfile', env.config.wallet.files.wwdr, '-purpose', 'any', '-out', '/dev/null']);
      assert.equal(r.status, 0, `signature verification failed: ${r.stderr}`);
    }

    // the wallet barcode is accepted by the staff scanner and stamps the right card
    const { client: staff } = await env.login();
    const scan = await (await staff.send('POST', '/api/staff/scan', { code: barcode.message })).json();
    assert.equal(scan.card.cardId, cardId);
    assert.equal((await staff.stamp(cardId, { scanCode: barcode.message })).status, 200);
    // revoking makes the old pass barcode useless
    await staff.send('POST', `/api/admin/customers/${cardId}/revoke-qr`);
    assert.equal((await (await staff.send('POST', '/api/staff/scan', { code: barcode.message })).json()).error, 'qr_revoked');
  } finally {
    await env.close();
  }
});

test('PassKit web service: registration, changed serials, push and pass updates', async () => {
  const env = await setup({ wallet: true });
  try {
    const { cardId, token } = await env.register();
    await downloadPass(env, token);
    const card = env.app.db.cards[cardId];
    const serial = card.walletSerial;
    const passType = 'pass.test.morberry';
    const authToken = env.app.wallet.passJson(card, serial).authenticationToken;
    const device = 'device0123456789abcdef';
    const pushToken = 'ab'.repeat(32);
    const regPath = `/wallet/v1/devices/${device}/registrations/${passType}/${serial}`;
    const auth = { Authorization: `ApplePass ${authToken}` };

    assert.equal((await env.api(regPath, env.json('POST', { pushToken }, { Authorization: 'ApplePass wrong-token-0123456789' }))).status, 401);
    assert.equal((await env.api(regPath, env.json('POST', { pushToken }, auth))).status, 201);
    assert.equal((await env.api(regPath, env.json('POST', { pushToken }, auth))).status, 200);

    const list = await env.api(`/wallet/v1/devices/${device}/registrations/${passType}`);
    const { serialNumbers, lastUpdated } = await list.json();
    assert.deepEqual(serialNumbers, [serial]);
    assert.equal((await env.api(`/wallet/v1/devices/${device}/registrations/${passType}?passesUpdatedSince=${lastUpdated}`)).status, 204);

    const passUrl = `/wallet/v1/passes/${passType}/${serial}`;
    const first = await env.api(passUrl, { headers: auth });
    assert.equal(first.status, 200);
    const lastModified = first.headers.get('last-modified');
    assert.equal((await env.api(passUrl, { headers: { ...auth, 'If-Modified-Since': lastModified } })).status, 304);

    // a rejected stamp must not push; a confirmed one pushes exactly once
    const { client: staff } = await env.login();
    await staff.stamp(cardId, { quantity: 99 });
    await new Promise((r) => setImmediate(r));
    assert.equal(env.pushes.length, 0);
    env.clock.t += 2000;
    await staff.stamp(cardId);
    await new Promise((r) => setTimeout(r, 20));
    assert.deepEqual(env.pushes, [pushToken]);

    const changed = await (await env.api(`/wallet/v1/devices/${device}/registrations/${passType}?passesUpdatedSince=${lastUpdated}`)).json();
    assert.deepEqual(changed.serialNumbers, [serial]);
    const updated = await env.api(passUrl, { headers: { ...auth, 'If-Modified-Since': lastModified } });
    assert.equal(updated.status, 200);

    assert.equal((await env.api(regPath, { method: 'DELETE', headers: auth })).status, 200);
    assert.equal((await env.api(`/wallet/v1/devices/${device}/registrations/${passType}`)).status, 204);
    assert.equal((await env.api('/wallet/v1/log', env.json('POST', { logs: ['test'] }))).status, 200);
  } finally {
    await env.close();
  }
});

test('expired or forged download links are refused', async () => {
  const env = await setup({ wallet: true });
  try {
    const { token } = await env.register();
    const { url } = await (await env.customer(token).send('POST', '/api/wallet/pass-link')).json();
    assert.equal((await env.api(url.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')))).status, 404);
    env.clock.t += 121_000;
    assert.equal((await env.api(url)).status, 410);
  } finally {
    await env.close();
  }
});
