/** Reads and validates configuration from environment variables. Fails fast with clear messages. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { hmac, randomToken } from './util.mjs';
import { loadSigner } from './wallet/pkpass.mjs';

export function loadConfig(env, { serverDir }) {
  const production = env.NODE_ENV === 'production';
  const dataFile = resolve(env.DATA_FILE ?? join(serverDir, 'data', 'cards.json'));
  const problems = [];

  // One master secret; purpose-specific keys are derived from it.
  let appSecret = env.APP_SECRET ?? '';
  if (!appSecret) {
    if (production) problems.push('APP_SECRET is required in production (at least 32 random characters).');
    else {
      const file = join(dirname(dataFile), 'dev-secret.key');
      if (existsSync(file)) appSecret = readFileSync(file, 'utf8').trim();
      else {
        appSecret = randomToken(48);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, appSecret, { mode: 0o600 });
      }
    }
  } else if (appSecret.length < 32) problems.push('APP_SECRET must be at least 32 characters.');

  const publicBaseUrl = (env.PUBLIC_BASE_URL ?? '').replace(/\/+$/, '');
  if (production && publicBaseUrl && !publicBaseUrl.startsWith('https://')) problems.push('PUBLIC_BASE_URL must use https:// in production.');

  const demoMode = env.DEMO_MODE === 'true';
  if (demoMode && production) problems.push('DEMO_MODE must not be enabled in production.');

  const location =
    env.STORE_LATITUDE && env.STORE_LONGITUDE
      ? { latitude: Number(env.STORE_LATITUDE), longitude: Number(env.STORE_LONGITUDE) }
      : null;

  // Apple Wallet: either fully configured or off. Partial configuration is an error.
  const walletVars = ['WALLET_PASS_TYPE_ID', 'WALLET_TEAM_ID', 'WALLET_CERT_PATH', 'WALLET_KEY_PATH', 'WALLET_WWDR_PATH'];
  const walletSet = walletVars.filter((k) => env[k]);
  let wallet = null;
  if (walletSet.length > 0) {
    const missing = walletVars.filter((k) => !env[k]);
    if (missing.length) problems.push(`Apple Wallet is partially configured; missing: ${missing.join(', ')}`);
    else if (!publicBaseUrl.startsWith('https://')) problems.push('Apple Wallet needs PUBLIC_BASE_URL with https:// (Apple only calls HTTPS web services).');
    else {
      try {
        const certPem = readFileSync(env.WALLET_CERT_PATH, 'utf8');
        const keyPem = readFileSync(env.WALLET_KEY_PATH, 'utf8');
        const wwdrPem = readFileSync(env.WALLET_WWDR_PATH, 'utf8');
        const signer = loadSigner({ certPem, keyPem, keyPassphrase: env.WALLET_KEY_PASSPHRASE, wwdrPem });
        if (signer.notAfter < new Date()) problems.push(`Wallet certificate expired on ${signer.notAfter.toISOString()}`);
        wallet = {
          passTypeId: env.WALLET_PASS_TYPE_ID,
          teamId: env.WALLET_TEAM_ID,
          signer,
          certPem,
          keyPem,
          keyPassphrase: env.WALLET_KEY_PASSPHRASE,
          apnsHost: env.APNS_HOST ?? 'https://api.push.apple.com',
          publicBaseUrl,
          authSecret: hmac(appSecret, 'wallet'),
          assetsDir: env.WALLET_ASSETS_DIR ?? join(serverDir, 'wallet-assets'),
          storeAddress: env.STORE_ADDRESS ?? 'Morberry · Fahrgasse 84, 60311 Frankfurt am Main',
          location,
        };
      } catch (err) {
        problems.push(`Apple Wallet certificates could not be loaded: ${err.message}`);
      }
    }
  }

  if (problems.length) {
    const err = new Error(`Configuration error:\n - ${problems.join('\n - ')}`);
    err.problems = problems;
    throw err;
  }

  return {
    production,
    port: Number(env.PORT ?? 8787),
    host: env.HOST ?? '0.0.0.0',
    dataFile,
    staticDir: resolve(env.STATIC_DIR ?? join(serverDir, '..', 'dist')),
    defaultsFile: env.CONFIG_FILE ?? join(serverDir, 'config.json'),
    qrSecret: hmac(appSecret, 'qr'),
    qrTtlSeconds: Number(env.QR_TTL_SECONDS ?? 120),
    cookieSecure: production || env.COOKIE_SECURE === 'true',
    trustProxy: env.TRUST_PROXY === 'true',
    demoMode,
    publicBaseUrl,
    adminBootstrap: env.ADMIN_USERNAME && env.ADMIN_PASSWORD ? { username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD } : null,
    wallet,
  };
}
