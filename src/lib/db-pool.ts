export type DatabasePoolConfig = {
  max: number;
  idleTimeoutSeconds: number;
  connectTimeoutSeconds: number;
  maxLifetimeSeconds: number;
};

export const DEFAULT_DATABASE_POOL: DatabasePoolConfig = {
  max: 5,
  idleTimeoutSeconds: 20,
  connectTimeoutSeconds: 15,
  maxLifetimeSeconds: 1800,
};

export const MAX_DATABASE_POOL = 20;

/**
 * Resolves the pg pool settings. Serverless functions should keep `max` small
 * and use the Supabase transaction pooler connection string; long-running
 * servers can raise `DATABASE_POOL_MAX` up to 20.
 */
export function resolveDatabasePoolConfig(
  env: Record<string, string | undefined> = process.env,
): DatabasePoolConfig {
  const parsed = Number.parseInt(env.DATABASE_POOL_MAX ?? "", 10);
  const max =
    Number.isFinite(parsed) && parsed > 0
      ? Math.min(parsed, MAX_DATABASE_POOL)
      : DEFAULT_DATABASE_POOL.max;
  return { ...DEFAULT_DATABASE_POOL, max };
}
