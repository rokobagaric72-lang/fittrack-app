/** Entry point: `npm start` (production) or `npm run server` (development). Configuration: see .env.example */
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.mjs';
import { loadConfig } from './lib/config.mjs';

const serverDir = dirname(fileURLToPath(import.meta.url));

let config;
try {
  config = loadConfig(process.env, { serverDir });
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

let app;
try {
  app = await createApp({ config });
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const server = createServer(app.handler);
server.headersTimeout = 20_000;
server.requestTimeout = 30_000;

server.listen(config.port, config.host, () => {
  const users = Object.keys(app.db.users).length;
  console.log(`Morberry loyalty server on http://localhost:${config.port}`);
  console.log(`  Data:     ${config.dataFile}`);
  console.log(`  Frontend: ${existsSync(join(config.staticDir, 'index.html')) ? config.staticDir : 'not built (run "npm run build")'}`);
  console.log(`  Wallet:   ${app.wallet.enabled ? `enabled (${config.wallet.passTypeId})` : 'not configured – button stays disabled (see docs/PRODUKT.md)'}`);
  console.log(`  Accounts: ${users} ${users === 0 ? '– create one with "npm run user -- add <name> --role admin"' : ''}`);
  if (config.demoMode) console.log('  DEMO MODE: new cards start with a welcome stamp.');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    app.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  });
}
