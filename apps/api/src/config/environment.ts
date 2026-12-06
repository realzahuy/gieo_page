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

/**
 * WEB_ORIGIN may list several comma-separated origins (for example localhost plus a dev tunnel).
 * The first one is canonical and is used to build links in emails.
 */
const webOrigins = (process.env.WEB_ORIGIN ?? 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/u, ''))
  .filter(Boolean);

export const environment = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  databaseUrl: required('DATABASE_URL'),
  port: Number(process.env.PORT ?? process.env.API_PORT ?? 4000),
  webOrigin: webOrigins[0] ?? 'http://localhost:3000',
  webOrigins,
  sessionSecret: required('SESSION_SECRET'),
  masterKey: required('MASTER_KEY'),
  mailRoot: resolve(process.cwd(), '../../.runtime/mail'),
  /** `database` writes each message to .runtime/mail as JSON; `smtp` delivers through EMAIL_HOST. */
  emailMode: process.env.EMAIL_DELIVERY_MODE ?? 'database',
  smtp: {
    host: process.env.EMAIL_HOST ?? '',
    port: Number(process.env.EMAIL_PORT ?? 587),
    /** EMAIL_USE_SSL=true means implicit TLS (port 465); otherwise STARTTLS is used when EMAIL_USE_TLS. */
    secure: /^true$/iu.test(process.env.EMAIL_USE_SSL ?? ''),
    requireTls: /^true$/iu.test(process.env.EMAIL_USE_TLS ?? 'true'),
    user: process.env.EMAIL_HOST_USER ?? '',
    password: process.env.EMAIL_HOST_PASSWORD ?? '',
    from: process.env.EMAIL_FROM ?? process.env.EMAIL_HOST_USER ?? '',
  },
  isProduction: process.env.NODE_ENV === 'production',
} as const;

export function isAllowedOrigin(origin: string | undefined) {
  return !!origin && environment.webOrigins.includes(origin);
}
