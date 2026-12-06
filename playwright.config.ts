import { defineConfig } from '@playwright/test';
import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(process.cwd(), '.env'), quiet: true });
const databaseUrl = new URL(process.env.DATABASE_URL!);
databaseUrl.pathname = '/gieo_test';
const sharedEnv = {
  ...process.env,
  DATABASE_URL: databaseUrl.toString(),
  WEB_ORIGIN: 'http://127.0.0.1:3001',
  NEXT_PUBLIC_API_URL: 'http://127.0.0.1:4001/api/v1',
  NEXT_PUBLIC_SITE_URL: 'http://127.0.0.1:3001',
  API_PORT: '4001',
  NEXT_DIST_DIR: '.next-e2e',
  NEXT_TELEMETRY_DISABLED: '1',
  MEDIA_STORAGE_DEFAULT: 'r2',
  MEDIA_S3_STORES: 'r2',
  MEDIA_R2_ENDPOINT: 'http://127.0.0.1:4002',
  MEDIA_R2_REGION: 'auto',
  MEDIA_R2_BUCKET: 'gieo-media-test',
  MEDIA_R2_ACCESS_KEY_ID: 'local-test',
  MEDIA_R2_SECRET_ACCESS_KEY: 'local-test',
};

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  globalSetup: './tests/e2e/global-setup.ts',
  reporter: [['list'], ['html', { outputFolder: '.artifacts/playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:3001',
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  outputDir: '.artifacts/playwright-results',
  webServer: [
    {
      command: 'node scripts/test-s3.cjs',
      url: 'http://127.0.0.1:4002/health',
      reuseExistingServer: false,
    },
    {
      command: 'pnpm --filter @gieo/api start',
      url: 'http://127.0.0.1:4001/api/v1/health',
      reuseExistingServer: true,
      timeout: 120_000,
      env: sharedEnv,
    },
    {
      command: 'pnpm --filter @gieo/web exec next dev --port 3001',
      url: 'http://127.0.0.1:3001',
      reuseExistingServer: true,
      timeout: 120_000,
      env: sharedEnv,
    },
  ],
});
