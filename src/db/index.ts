import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { resolveDatabasePoolConfig } from "@/lib/db-pool";
import { logger } from "@/lib/logger";
import * as schema from "./schema";

function createDatabase(connectionString: string) {
  const pool = resolveDatabasePoolConfig();
  const url = new URL(connectionString);
  const sslMode = url.searchParams.get("sslmode");
  const isLocal =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.hostname === "::1";
  const useSsl = sslMode ? sslMode !== "disable" : !isLocal;
  const ca = process.env.DATABASE_SSL_CA;
  // Supabase's pooler presents a certificate chain that Node does not trust by
  // default. Allow a custom CA via DATABASE_SSL_CA for full verification;
  // otherwise keep the connection encrypted but skip chain verification for
  // the Supabase pooler, matching Supabase's guidance.
  const isSupabasePooler = url.hostname.endsWith(".pooler.supabase.com");
  const ssl = useSsl
    ? ca
      ? { ca, rejectUnauthorized: true }
      : isSupabasePooler
        ? { rejectUnauthorized: false }
        : true
    : undefined;
  // Remove sslmode so pg does not override our explicit ssl config.
  url.searchParams.delete("sslmode");
  const client = new Pool({
    connectionString: url.toString(),
    ssl,
    max: pool.max,
    idleTimeoutMillis: pool.idleTimeoutSeconds * 1000,
    connectionTimeoutMillis: pool.connectTimeoutSeconds * 1000,
    maxLifetimeSeconds: pool.maxLifetimeSeconds,
  });
  // Idle clients can emit errors (for example when the pooler closes a
  // connection). Log them so they never crash the server process.
  client.on("error", (error) => {
    logger.error("Database pool error", { error: error.message });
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
