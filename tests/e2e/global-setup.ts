import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { createRequire } from 'node:module';

export default async function globalSetup() {
  const root = process.cwd();
  config({ path: resolve(root, '.env'), quiet: true });
  const databasePackage = resolve(root, 'packages/database');
  const databaseUrl = new URL(process.env.DATABASE_URL!);
  databaseUrl.pathname = '/gieo_test';
  process.env.DATABASE_URL = databaseUrl.toString();
  process.env.NODE_ENV = 'test';
  const options = { cwd: databasePackage, env: process.env, stdio: 'inherit' as const };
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
  const requireDatabase = createRequire(resolve(databasePackage, 'package.json'));
  const { PrismaClient } = requireDatabase('@prisma/client');
  const prisma = new PrismaClient();
  await prisma.session.deleteMany({ where: { user: { email: process.env.SEED_ADMIN_EMAIL } } });
  await prisma.contact.deleteMany({ where: { email: { startsWith: 'e2e-' } } });
  await prisma.page.updateMany({
    where: { key: { in: ['privacy', 'rules'] } },
    data: { status: 'DRAFT', publishedAt: null },
  });
  await prisma.setting.update({
    where: { key: 'membership' },
    data: {
      value: {
        registrationOpen: false,
        privacyPolicyVersion: null,
        publicVerificationEnabled: true,
      },
    },
  });
  await prisma.$disconnect();
}
