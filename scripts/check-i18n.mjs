// Fails (exit 1) when a locale is missing or has extra keys compared with the reference (es).
// Run with: npm run i18n:check
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LOCALES_DIR = new URL('../src/i18n/locales/', import.meta.url);
const REFERENCE = 'es';

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? flatten(value, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );

const read = (lang, file) =>
  JSON.parse(readFileSync(join(fileURLToPath(LOCALES_DIR), lang, file), 'utf8'));

const languages = readdirSync(LOCALES_DIR);
const files = readdirSync(new URL(`${REFERENCE}/`, LOCALES_DIR));
let failed = false;

for (const lang of languages.filter((l) => l !== REFERENCE)) {
  for (const file of files) {
    let keys;
    try {
      keys = new Set(flatten(read(lang, file)));
    } catch {
      console.error(`✗ ${lang}/${file}: missing or invalid JSON`);
      failed = true;
      continue;
    }
    const expected = new Set(flatten(read(REFERENCE, file)));
    const missing = [...expected].filter((k) => !keys.has(k));
    const extra = [...keys].filter((k) => !expected.has(k));
    if (missing.length || extra.length) {
      failed = true;
      console.error(`✗ ${lang}/${file}`);
      missing.forEach((k) => console.error(`    missing: ${k}`));
      extra.forEach((k) => console.error(`    extra:   ${k}`));
    }
  }
}

if (failed) process.exit(1);
console.log(`✓ i18n: ${languages.join(', ')} are in sync`);
