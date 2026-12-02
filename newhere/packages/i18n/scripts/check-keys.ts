/**
 * Fails if the mobile app uses a static translation key that does not exist in the English source.
 *   pnpm --filter @newhere/i18n check:keys
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { en } from '../src/locales/en';

const root = resolve(import.meta.dirname, '../../../apps/mobile/src');
const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.tsx?$/.test(name)) files.push(p);
  }
};
walk(root);

const exists = (key: string): boolean => {
  let node: unknown = en;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in node) node = (node as Record<string, unknown>)[part];
    else if (node && typeof node === 'object' && (`${part}_one` in node || `${part}_other` in node)) return true;
    else return false;
  }
  return typeof node === 'string' || (typeof node === 'object' && node !== null);
};

const missing = new Set<string>();
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) if (!exists(m[1]!)) missing.add(`${m[1]}  (${file.replace(root, '')})`);
  for (const m of src.matchAll(/'((?:errors|reminders|feedback)\.[a-zA-Z0-9_]+)'/g))
    if (!exists(m[1]!)) missing.add(`${m[1]}  (${file.replace(root, '')})`);
}
if (missing.size) {
  console.error(`Missing translation keys:\n${[...missing].join('\n')}`);
  process.exit(1);
}
console.log(`All static translation keys exist (${files.length} files checked).`);
