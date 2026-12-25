import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import { accounts, sessions, users, verifications } from "@/db/schema";
import { getServerEnv } from "@/lib/env";

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET ?? process.env.BETTER_AUTH_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET must be set to at least 32 characters in production.",
    );
  }
  console.warn(
    "AUTH_SECRET is not configured; using an insecure development-only secret.",
  );
  return "dev-only-insecure-auth-secret-do-not-use-in-production";
}

function buildAuth() {
  return betterAuth({
    baseURL: getServerEnv().APP_URL,
    secret: getAuthSecret(),
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
    },
    plugins: [nextCookies()],
  });
}

let authInstance: ReturnType<typeof buildAuth> | null = null;

/**
 * Lazily creates the auth instance so that builds and tests never require
 * a live database or configured secrets. The instance is cached for the
 * lifetime of the process.
 */
export function getAuth(): ReturnType<typeof buildAuth> {
  authInstance ??= buildAuth();
  return authInstance;
}
