import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import { accounts, sessions, users, verifications } from "@/db/schema";
import {
  deliverPasswordResetEmail,
  deliverVerificationEmail,
} from "@/lib/email";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";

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
  logger.warn(
    "AUTH_SECRET is not configured; using an insecure development-only secret.",
  );
  return "dev-only-insecure-auth-secret-do-not-use-in-production";
}

export function isGoogleAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

/**
 * Origins Better Auth accepts for callbacks and redirects. APP_URL is the
 * canonical origin; Vercel preview deployments are added when present, and
 * localhost is allowed outside production.
 */
export function buildTrustedOrigins(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const origins = new Set<string>();
  const appUrl = env.APP_URL?.trim();
  if (appUrl) {
    try {
      origins.add(new URL(appUrl).origin);
    } catch {
      // APP_URL is validated by getServerEnv; ignore malformed values here.
    }
  }
  const vercelUrl = env.VERCEL_URL?.trim();
  if (vercelUrl) {
    origins.add(`https://${vercelUrl}`);
  }
  if (env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
  }
  return [...origins];
}

function buildAuth() {
  const env = getServerEnv();
  const googleConfigured = isGoogleAuthConfigured();
  return betterAuth({
    baseURL: env.APP_URL,
    secret: getAuthSecret(),
    trustedOrigins: buildTrustedOrigins(),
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
      // Existing accounts were created before verification emails were
      // available, so verification is sent but not required yet. Turning
      // this on later will require a backfill of existing users.
      requireEmailVerification: false,
      sendResetPassword: async ({ user, url }) => {
        await deliverPasswordResetEmail({
          to: user.email,
          name: user.name,
          url,
        });
      },
      resetPasswordTokenExpiresIn: 60 * 60,
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        await deliverVerificationEmail({
          to: user.email,
          name: user.name,
          url,
        });
      },
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60,
    },
    socialProviders: googleConfigured
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID ?? "",
            clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
          },
        }
      : undefined,
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 5 },
        "/send-verification-email": { window: 60, max: 5 },
      },
      customStorage: {
        consume: async (key, rule) => {
          const result = await checkRateLimit(
            `auth:${key}`,
            rule.max,
            rule.window * 1000,
          );
          return {
            allowed: result.allowed,
            retryAfter: result.allowed
              ? null
              : Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000)),
          };
        },
      },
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
