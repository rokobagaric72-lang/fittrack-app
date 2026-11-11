import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import forge from 'node-forge';
import { createApp } from '../app.mjs';
import { loadSigner } from '../lib/wallet/pkpass.mjs';

export const serverDir = join(dirname(fileURLToPath(import.meta.url)), '..');
export const silentLog = { info() {}, warn() {}, error() {} };
export const ADMIN = { username: 'admin', password: 'admin-password-123' };

/** Self-signed stand-ins for Apple's WWDR intermediate and a Pass Type ID certificate (tests only). */
export function makeTestCertificates(dir) {
  const mk = () => {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    return {
      priv: forge.pki.privateKeyFromPem(privateKey.export({ type: 'pkcs1', format: 'pem' })),
      pub: forge.pki.publicKeyFromPem(publicKey.export({ type: 'spki', format: 'pem' })),
    };
  };
  const ca = mk();
  const caCert = forge.pki.createCertificate();
  caCert.publicKey = ca.pub;
  caCert.serialNumber = '01';
  caCert.validity.notBefore = new Date(Date.now() - 86400_000);
  caCert.validity.notAfter = new Date(Date.now() + 365 * 86400_000);
  const caAttrs = [{ name: 'commonName', value: 'Test WWDR (not Apple)' }];
  caCert.setSubject(caAttrs);
  caCert.setIssuer(caAttrs);
  caCert.setExtensions([{ name: 'basicConstraints', cA: true }, { name: 'keyUsage', keyCertSign: true, digitalSignature: true }]);
  caCert.sign(ca.priv, forge.md.sha256.create());

  const leaf = mk();
  const cert = forge.pki.createCertificate();
  cert.publicKey = leaf.pub;
  cert.serialNumber = '02';
  cert.validity.notBefore = new Date(Date.now() - 86400_000);
  cert.validity.notAfter = new Date(Date.now() + 365 * 86400_000);
  cert.setSubject([{ name: 'commonName', value: 'Pass Type ID: pass.test.morberry' }]);
  cert.setIssuer(caAttrs);
  cert.setExtensions([{ name: 'keyUsage', digitalSignature: true }]);
  cert.sign(ca.priv, forge.md.sha256.create());

  const files = {
    cert: join(dir, 'pass-cert.pem'),
    key: join(dir, 'pass-key.pem'),
    wwdr: join(dir, 'wwdr.pem'),
  };
  writeFileSync(files.cert, forge.pki.certificateToPem(cert));
  writeFileSync(files.key, forge.pki.privateKeyToPem(leaf.priv));
  writeFileSync(files.wwdr, forge.pki.certificateToPem(caCert));
  return files;
}

export async function setup({ wallet = false, demo = false, dataFile, start = '2026-11-11T10:00:00Z' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'morberry-test-'));
  const clock = { t: Date.parse(start) };
  const now = () => clock.t;
  let walletConfig = null;
  if (wallet) {
    const f = makeTestCertificates(dir);
    const { readFileSync } = await import('node:fs');
    const certPem = readFileSync(f.cert, 'utf8');
    const keyPem = readFileSync(f.key, 'utf8');
    const wwdrPem = readFileSync(f.wwdr, 'utf8');
    walletConfig = {
      passTypeId: 'pass.test.morberry',
      teamId: 'TEAMID1234',
      signer: loadSigner({ certPem, keyPem, wwdrPem }),
      certPem,
      keyPem,
      publicBaseUrl: 'https://loyalty.example',
      authSecret: 'wallet-test-secret-0123456789abcdef',
      assetsDir: join(serverDir, 'wallet-assets'),
      storeAddress: 'Morberry · Fahrgasse 84, 60311 Frankfurt am Main',
      location: null,
      files: f,
    };
  }
  const config = {
    production: false,
    dataFile: dataFile ?? join(dir, 'data.json'),
    staticDir: join(dir, 'no-static'),
    defaultsFile: join(serverDir, 'config.json'),
    qrSecret: 'qr-test-secret-0123456789abcdef0123',
    qrTtlSeconds: 120,
    cookieSecure: false,
    trustProxy: false,
    demoMode: demo,
    publicBaseUrl: 'https://loyalty.example',
    adminBootstrap: ADMIN,
    wallet: walletConfig,
  };
  const pushes = [];
  const pushSender = {
    async send(token) {
      pushes.push(token);
      return { status: 200 };
    },
    close() {},
  };
  const app = await createApp({ config, now, pushSender, log: silentLog });
  const server = createServer(app.handler);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;

  const api = (path, init = {}) => fetch(base + path, init);
  const json = (method, body, headers = {}) => ({
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  async function register() {
    const res = await api('/api/loyalty/cards', json('POST', { acceptPrivacy: true }));
    if (res.status !== 201) throw new Error(`register failed ${res.status}`);
    return res.json();
  }
  const customer = (token) => ({
    get: (path) => api(path, { headers: { Authorization: `Bearer ${token}` } }),
    send: (method, path, body) => api(path, json(method, body, { Authorization: `Bearer ${token}` })),
    card: async () => (await api('/api/loyalty/card', { headers: { Authorization: `Bearer ${token}` } })).json(),
  });

  async function login(username = ADMIN.username, password = ADMIN.password) {
    const res = await api('/api/auth/login', json('POST', { username, password }, { 'X-Requested-With': 'morberry' }));
    const cookie = res.headers.get('set-cookie')?.split(';')[0];
    return { res, client: staffClient(cookie) };
  }
  function staffClient(cookie) {
    const headers = { Cookie: cookie ?? '', 'X-Requested-With': 'morberry' };
    let seq = 0;
    return {
      cookie,
      get: (path) => api(path, { headers }),
      send: (method, path, body) => api(path, json(method, body, headers)),
      stamp: (cardId, extra = {}) => api(`/api/staff/cards/${cardId}/stamps`, json('POST', { quantity: 1, idempotencyKey: `test-key-${Date.now()}-${++seq}`, ...extra }, headers)),
      redeem: (cardId, extra = {}) => api(`/api/staff/cards/${cardId}/redeem`, json('POST', { idempotencyKey: `redeem-key-${Date.now()}-${++seq}`, ...extra }, headers)),
    };
  }

  async function close() {
    app.close();
    await new Promise((r) => server.close(r));
    server.closeAllConnections?.();
    rmSync(dir, { recursive: true, force: true });
  }

  return { app, base, api, json, clock, pushes, dir, config, register, customer, login, staffClient, close };
}
