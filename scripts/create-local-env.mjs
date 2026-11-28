import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const target = resolve(root, '.env');
const replacements = new Map([
  ['SESSION_SECRET', randomBytes(32).toString('base64')],
  ['MASTER_KEY', randomBytes(32).toString('base64')],
  ['SEED_ADMIN_PASSWORD', randomBytes(24).toString('base64url')],
]);

const template = readFileSync(resolve(root, '.env.example'), 'utf8');
const output = template
  .split(/\r?\n/)
  .map((line) => {
    const separator = line.indexOf('=');
    if (separator < 0) return line;
    const key = line.slice(0, separator);
    return replacements.has(key) ? `${key}=${replacements.get(key)}` : line;
  })
  .join('\n');

writeFileSync(target, output, { flag: 'wx', mode: 0o600 });
console.log(
  'Created .env with random application secrets. Set DATABASE_URL for your PostgreSQL server before running migrations.',
);
