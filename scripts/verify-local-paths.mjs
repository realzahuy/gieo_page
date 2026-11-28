import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
for (const directory of ['.runtime', '.artifacts']) {
  mkdirSync(resolve(root, directory), { recursive: true });
}

for (const name of ['npm_config_cache', 'PNPM_HOME', 'PLAYWRIGHT_BROWSERS_PATH']) {
  const value = process.env[name];
  if (value && !resolve(root, value).startsWith(root)) {
    throw new Error(`${name} must point inside the project: ${value}`);
  }
}
