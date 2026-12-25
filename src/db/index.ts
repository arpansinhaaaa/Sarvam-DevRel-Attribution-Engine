import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function createDatabase(connectionString: string) {
  const client = postgres(connectionString, { prepare: false });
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
