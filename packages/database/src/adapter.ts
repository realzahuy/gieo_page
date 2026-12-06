import { PrismaPg } from '@prisma/adapter-pg';

export function createPrismaAdapter(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('DATABASE_URL is required.');

  const params = new URL(connectionString).searchParams;
  const connectionLimit = params.get('connection_limit');
  return new PrismaPg(
    {
      connectionString,
      connectionTimeoutMillis:
        Number(params.get('connect_timeout') ?? params.get('pool_timeout') ?? 5) * 1_000,
      idleTimeoutMillis: Number(params.get('max_idle_connection_lifetime') ?? 300) * 1_000,
      maxLifetimeSeconds: Number(params.get('max_connection_lifetime') ?? 0),
      ...(connectionLimit === null ? {} : { max: Number(connectionLimit) }),
    },
    { schema: params.get('schema') ?? 'public' },
  );
}
