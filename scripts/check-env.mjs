/**
 * Prints which environment variables are set, empty or missing without
 * ever printing their values. Reads .env, then .env.local, then the
 * process environment.
 *
 * Usage: npm run env:check
 */
import { existsSync, readFileSync } from "node:fs";

const GROUPS = [
  {
    name: "Required in production",
    keys: [
      ["DATABASE_URL", "PostgreSQL connection string"],
      ["AUTH_SECRET", "Session signing secret (32+ characters)"],
      ["APP_URL", "Public URL of the app"],
      ["ENCRYPTION_KEY", "Integration secret encryption key (32+ characters)"],
    ],
  },
  {
    name: "Recommended",
    keys: [
      ["CRON_SECRET", "Bearer secret for /api/cron/* routes"],
      ["UPSTASH_REDIS_REST_URL", "Shared rate limits (falls back to in-memory)"],
      ["UPSTASH_REDIS_REST_TOKEN", "Shared rate limits token"],
      ["RESEND_API_KEY", "Transactional email through Resend"],
      ["RESEND_FROM_EMAIL", "Verified Resend sender address"],
      ["EMAIL_NOTIFICATIONS_ENABLED", "Set to true to send notification emails"],
      ["SUPPORT_EMAIL", "Public support email on /support and /contact"],
      ["SENTRY_DSN", "Error tracking through Sentry"],
    ],
  },
  {
    name: "Optional integrations",
    keys: [
      ["GITHUB_CLIENT_ID", "GitHub OAuth client ID"],
      ["GITHUB_CLIENT_SECRET", "GitHub OAuth client secret"],
      ["GOOGLE_CLIENT_ID", "Google OAuth client ID"],
      ["GOOGLE_CLIENT_SECRET", "Google OAuth client secret"],
      ["SARVAM_API_KEY", "Live Sarvam AI features"],
      ["SARVAM_COWORK_AGENT_ID", "CoWork weekly report agent"],
    ],
  },
];

function parseEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    out[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const fileEnv = {
  ...parseEnvFile(".env"),
  ...parseEnvFile(".env.local"),
};
const env = { ...fileEnv, ...process.env };

function status(key) {
  const value = env[key];
  if (value === undefined) return "MISSING";
  if (value.trim() === "") return "EMPTY";
  return "SET";
}

let missingRequired = 0;
for (const group of GROUPS) {
  console.log(`\n${group.name}`);
  for (const [key, description] of group.keys) {
    const state = status(key);
    if (group.name === "Required in production" && state !== "SET") {
      missingRequired += 1;
    }
    console.log(`  ${state.padEnd(8)} ${key.padEnd(32)} ${description}`);
  }
}

for (const key of ["AUTH_SECRET", "ENCRYPTION_KEY"]) {
  const value = env[key];
  if (value && value.trim().length > 0 && value.trim().length < 32) {
    console.log(`\nWarning: ${key} is shorter than 32 characters.`);
  }
}

console.log(
  missingRequired === 0
    ? "\nAll required production variables are set."
    : `\n${missingRequired} required production variable(s) are missing.`,
);
console.log(
  "Optional variables left empty keep the app in demo mode: GitHub and Google OAuth, Resend email, Upstash rate limits and Sentry stay off until set.",
);
process.exit(missingRequired === 0 ? 0 : 1);
