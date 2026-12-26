import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { resolveDatabasePoolConfig } from "@/lib/db-pool";
import * as schema from "./schema";

function createDatabase(connectionString: string) {
  const pool = resolveDatabasePoolConfig();
  const client = postgres(connectionString, {
    prepare: false,
    max: pool.max,
    idle_timeout: pool.idleTimeoutSeconds,
    connect_timeout: pool.connectTimeoutSeconds,
    max_lifetime: pool.maxLifetimeSeconds,
  });
  return drizzle(client, { schema });
}

export type Database = ReturnType<typeof createDatabase>;

let database: Database | null = null;

/**
 * Lazily creates and caches the organisation-scoped database client.
 * Callers must scope every query to the authenticated organisation.
 */
export function getDb(): Database {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Set it in .env.local before using the database.",
    );
  }
  database ??= createDatabase(connectionString);
  return database;
}

export type DatabaseHealth = {
  ok: boolean;
  latencyMs: number;
  error?: string;
};

/**
 * Runs a cheap `select 1` to confirm the database is reachable. Used by the
 * health endpoint and safe to call from monitoring.
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealth> {
  const started = Date.now();
  try {
    const db = getDb();
    await db.execute(sql`select 1`);
    return { ok: true, latencyMs: Date.now() - started };
  } catch (error) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      error:
        error instanceof Error
          ? error.message
          : "Database health check failed.",
    };
  }
}
