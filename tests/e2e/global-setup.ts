import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { createPrismaAdapter, PrismaClient } from '../../packages/database';

export default async function globalSetup() {
  const root = process.cwd();
  config({ path: resolve(root, '.env'), quiet: true });
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) throw new Error('SEED_ADMIN_EMAIL is required.');
  const databasePackage = resolve(root, 'packages/database');
  const databaseUrl = new URL(process.env.DATABASE_URL!);
  databaseUrl.pathname = '/gieo_test';
  process.env.DATABASE_URL = databaseUrl.toString();
  process.env.NODE_ENV = 'test';
  const options = {
    cwd: databasePackage,
    env: { ...process.env, MEDIA_SITE_STORAGE_ID: 'r2' },
    stdio: 'inherit' as const,
  };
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
  const prisma = new PrismaClient({ adapter: createPrismaAdapter() });
  try {
    await prisma.session.deleteMany({ where: { user: { email: adminEmail } } });
    await prisma.contact.deleteMany({ where: { email: { startsWith: 'e2e-' } } });
    const siteImages = await prisma.media.findMany({
      where: {
        storageId: 'r2',
        objectKey: { startsWith: 'site/' },
        mimeType: { in: ['image/png', 'image/webp'] },
      },
      select: { objectKey: true, mimeType: true, size: true },
    });
    const thumbnails: Record<string, Buffer> = {
      'image/png': Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEUlEQVQImWM4eO8cVsQwtCQApgybQStMGlIAAAAASUVORK5CYII=',
        'base64',
      ),
      'image/webp': Buffer.from(
        'UklGRiwAAABXRUJQVlA4ICAAAABQAQCdASoIAAgAAUAmJQBOgAAP75Kiaa+vWlubcQAA==',
        'base64',
      ),
    };
    for (const image of siteImages) {
      const thumbnail = thumbnails[image.mimeType];
      if (!image.objectKey || !thumbnail) continue;
      const response = await fetch('http://127.0.0.1:4002/gieo-media-test/' + image.objectKey, {
        method: 'PUT',
        headers: { 'Content-Type': image.mimeType },
        body: Buffer.concat([thumbnail], image.size),
      });
      if (!response.ok) throw new Error('Could not provision test image: ' + image.objectKey);
    }
  } finally {
    await prisma.$disconnect();
  }
}
