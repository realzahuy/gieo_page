import { resolve } from 'node:path';
import { config } from 'dotenv';

config({
  path: [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')],
  quiet: true,
});

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

export const environment = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl: required('DATABASE_URL'),
  port: Number(process.env.API_PORT ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
  sessionSecret: required('SESSION_SECRET'),
  masterKey: required('MASTER_KEY'),
  mediaRoot: resolve(process.cwd(), '../../', process.env.MEDIA_ROOT ?? '.runtime/media'),
  mailRoot: resolve(process.cwd(), '../../.runtime/mail'),
  emailMode: process.env.EMAIL_DELIVERY_MODE ?? 'database',
  isProduction: process.env.NODE_ENV === 'production',
} as const;
