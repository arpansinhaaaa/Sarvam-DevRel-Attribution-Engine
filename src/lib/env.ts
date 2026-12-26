import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().max(20).optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  APP_URL: z.string().url().default("http://localhost:3000"),
  GITHUB_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().min(1).optional(),
  EMAIL_NOTIFICATIONS_ENABLED: z.enum(["true", "false"]).optional(),
  SUPPORT_EMAIL: z.string().email().optional(),
  SARVAM_API_KEY: z.string().min(1).optional(),
  SARVAM_MODEL_105B: z.string().default("sarvam-105b"),
  SARVAM_MODEL_105B_CONVERSATIONS: z
    .string()
    .default("sarvam-105b-conversations"),
  SARVAM_PRISM_MODEL: z.string().default("sarvam-prism"),
  SARVAM_DICTATE_MODEL: z.string().default("dictate-v1-2026-11-05"),
  SARVAM_STT_MODEL: z.string().default("saaras:v4"),
  SARVAM_TTS_MODEL: z.string().default("bulbul:v4-flash"),
  SARVAM_TRANSLATE_MODEL: z.string().default("mayura:v1"),
  SARVAM_TRANSLATE_LONG_MODEL: z.string().default("sarvam-translate:v1"),
  SARVAM_DOCUMENT_MODEL: z.string().default("sarvam-vision-v1"),
  SARVAM_EMBEDDING_MODEL: z.string().default("embeddinggemma-2"),
  SARVAM_TOKEN_FACTORY_MODEL: z.string().min(1).optional(),
  SARVAM_TOKEN_FACTORY_FALLBACK_MODEL: z.string().min(1).optional(),
  SARVAM_COWORK_AGENT_ID: z.string().min(1).optional(),
  SARVAM_MANAGED_AGENTS_BASE_URL: z
    .string()
    .url()
    .default("https://chat.sarvamclaw.sarvam.ai"),
  ENCRYPTION_KEY: z.string().min(32).optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  CRON_SECRET: z.string().min(1).optional(),
  SENTRY_DSN: z.string().url().optional(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Validates the server environment on demand. Optional values stay
 * optional so that builds and tests can run without third-party
 * credentials; the application runs in demo mode when they are missing,
 * as required by the architecture. Empty strings in .env files count as
 * unset, so placeholder lines never break startup.
 */
export function getServerEnv(): ServerEnv {
  const raw = Object.fromEntries(
    Object.entries(process.env).filter(([, value]) => value !== ""),
  );
  const result = serverEnvSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid server environment: ${result.error.message}`);
  }
  return result.data;
}

export function isDatabaseConfigured(): boolean {
  const value = process.env.DATABASE_URL;
  return typeof value === "string" && value.length > 0;
}

export type ProductionEnvIssue = {
  key: string;
  message: string;
};

/**
 * Lists the environment problems that must stop a production server from
 * starting. Returns an empty list outside production so local demo mode and
 * tests keep working without credentials.
 */
export function collectProductionEnvIssues(
  env: NodeJS.ProcessEnv = process.env,
): ProductionEnvIssue[] {
  if (env.NODE_ENV !== "production") {
    return [];
  }
  const issues: ProductionEnvIssue[] = [];

  const databaseUrl = env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    issues.push({
      key: "DATABASE_URL",
      message: "DATABASE_URL is required in production.",
    });
  } else if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
    issues.push({
      key: "DATABASE_URL",
      message:
        "DATABASE_URL must be a postgres:// or postgresql:// connection string.",
    });
  }

  const authSecret = (env.AUTH_SECRET ?? env.BETTER_AUTH_SECRET)?.trim();
  if (!authSecret || authSecret.length < 32) {
    issues.push({
      key: "AUTH_SECRET",
      message: "AUTH_SECRET must be set to at least 32 characters in production.",
    });
  }

  const appUrl = env.APP_URL?.trim();
  if (!appUrl) {
    issues.push({
      key: "APP_URL",
      message: "APP_URL is required in production.",
    });
  } else {
    try {
      const parsed = new URL(appUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        issues.push({
          key: "APP_URL",
          message: "APP_URL must be an http(s) URL.",
        });
      } else if (
        parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1"
      ) {
        issues.push({
          key: "APP_URL",
          message:
            "APP_URL must be the public production URL, not localhost.",
        });
      }
    } catch {
      issues.push({
        key: "APP_URL",
        message: "APP_URL must be a valid URL.",
      });
    }
  }

  const encryptionKey = env.ENCRYPTION_KEY?.trim();
  if (!encryptionKey || encryptionKey.length < 32) {
    issues.push({
      key: "ENCRYPTION_KEY",
      message:
        "ENCRYPTION_KEY must be set to at least 32 characters in production.",
    });
  }

  return issues;
}

/**
 * Fails fast at server startup when production is misconfigured, instead of
 * silently falling back to localhost URLs or development secrets.
 */
export function validateProductionEnv(
  env: NodeJS.ProcessEnv = process.env,
): void {
  const issues = collectProductionEnvIssues(env);
  if (issues.length === 0) {
    return;
  }
  const details = issues
    .map((issue) => `- ${issue.key}: ${issue.message}`)
    .join("\n");
  throw new Error(`Production environment is not configured correctly:\n${details}`);
}
