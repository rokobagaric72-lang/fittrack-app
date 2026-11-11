#!/usr/bin/env node
/**
 * Account management without the web UI (e.g. first admin on a fresh install).
 *
 *   npm run user -- add <username> [--role admin|staff]     prints a generated password once
 *   npm run user -- reset <username>                        prints a new password, signs the user out
 *   npm run user -- list
 *
 * Stop the server first: the CLI writes the same data file.
 */
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAuth, generatePassword, publicUser } from './lib/auth.mjs';
import { loadConfig } from './lib/config.mjs';
import { openStore } from './lib/store.mjs';

const serverDir = dirname(fileURLToPath(import.meta.url));
const [cmd, name, ...rest] = process.argv.slice(2);
const role = rest.includes('--role') ? rest[rest.indexOf('--role') + 1] : 'staff';

try {
  const config = loadConfig(process.env, { serverDir });
  const store = openStore(config.dataFile, { log: { info: () => {} } });
  const auth = createAuth({ store, now: Date.now });
  const log = (action, target) => store.db.audit.push({ id: `au_cli_${Date.now()}`, at: new Date().toISOString(), actor: 'cli', action, target });

  if (cmd === 'add' && name) {
    const password = generatePassword();
    await auth.createUser({ username: name.toLowerCase(), password, role });
    log('user.create', name.toLowerCase());
    store.save();
    console.log(`Created ${role} "${name.toLowerCase()}".\nPassword (shown once): ${password}`);
  } else if (cmd === 'reset' && name) {
    const password = generatePassword();
    await auth.setPassword(name.toLowerCase(), password);
    log('user.password_reset', name.toLowerCase());
    store.save();
    console.log(`New password for "${name.toLowerCase()}" (shown once): ${password}`);
  } else if (cmd === 'list') {
    for (const u of Object.values(store.db.users).map(publicUser)) console.log(`${u.username.padEnd(20)} ${u.role.padEnd(6)} ${u.active ? 'active' : 'disabled'}`);
  } else {
    console.log('Usage: npm run user -- add <username> [--role admin|staff] | reset <username> | list');
    process.exit(1);
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
