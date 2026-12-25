import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  AUTH_URL: z.string().url().optional(),
  APP_URL: z.string().url().default("http://localhost:3000"),
  GITHUB_CLIENT_ID: z.string().min(1).optional(),
  GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
  SARVAM_API_KEY: z.string().min(1).optional(),
  SARVAM_MODEL_105B: z.string().default("sarvam-105b"),
  SARVAM_PRISM_MODEL: z.string().default("sarvam-prism"),
  SARVAM_DICTATE_MODEL: z.string().default("sarvam-dictate"),
  SARVAM_TOKEN_FACTORY_MODEL: z.string().min(1).optional(),
  SARVAM_TOKEN_FACTORY_FALLBACK_MODEL: z.string().min(1).optional(),
  ENCRYPTION_KEY: z.string().min(32).optional(),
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
