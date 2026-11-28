const { execFileSync } = require('node:child_process');
const { resolve } = require('node:path');
const { config } = require('dotenv');
const { createRequire } = require('node:module');

module.exports = async () => {
  const workspace = resolve(__dirname, '../../..');
  config({ path: resolve(workspace, '.env'), quiet: true });
  const databasePackage = resolve(workspace, 'packages/database');
  const requireDatabase = createRequire(resolve(databasePackage, 'package.json'));
  const { PrismaClient } = requireDatabase('@prisma/client');
  const prisma = new PrismaClient();
  const existing = await prisma.$queryRaw`SELECT 1 FROM pg_database WHERE datname = 'gieo_test'`;
  if (!existing.length) await prisma.$executeRawUnsafe('CREATE DATABASE "gieo_test"');
  await prisma.$disconnect();
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = '/gieo_test';
  process.env.DATABASE_URL = url.toString();
  process.env.NODE_ENV = 'test';
  const options = { cwd: databasePackage, env: process.env, stdio: 'inherit' };
  execFileSync(
    process.execPath,
    [resolve(databasePackage, 'scripts/prisma.mjs'), 'migrate', 'deploy'],
    options,
  );
  execFileSync(
    process.execPath,
    [resolve(databasePackage, 'node_modules/tsx/dist/cli.mjs'), 'prisma/seed.ts'],
    options,
  );
};
