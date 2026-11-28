import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from 'dotenv';

const root = fileURLToPath(new URL('../', import.meta.url));
const databaseRequire = createRequire(resolve(root, 'packages/database/package.json'));

export async function checkDatabase() {
  config({ path: resolve(root, '.env'), quiet: true });
  const value = process.env.DATABASE_URL;
  if (!value) throw new Error('Set DATABASE_URL in .env to your PostgreSQL server.');
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('DATABASE_URL in .env is not a valid PostgreSQL connection URL.');
  }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('DATABASE_URL must use the postgresql:// protocol.');
  }
  const { PrismaClient } = databaseRequire('@prisma/client');
  const client = new PrismaClient({ datasources: { db: { url: value } }, log: [] });
  const location = url.hostname + ':' + (url.port || '5432') + url.pathname;
  try {
    await client.$queryRawUnsafe('SELECT 1');
    console.log('[db] Connected to PostgreSQL at ' + location + '.');
  } catch (error) {
    const code = error.errorCode ?? error.code;
    const reason =
      code === 'P1000'
        ? 'Check the database username and password.'
        : code === 'P1003'
          ? 'Create the database before running migrations.'
          : 'Check that the PostgreSQL service is running and DATABASE_URL is correct.';
    throw new Error('Cannot connect to PostgreSQL at ' + location + '. ' + reason);
  } finally {
    await client.$disconnect();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkDatabase().catch((error) => {
    console.error('[db] ' + error.message);
    process.exitCode = 1;
  });
}
