import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.e2e", quiet: true });
loadEnv({ path: ".env.local", quiet: true });

if (process.env.E2E_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.E2E_DATABASE_URL;
}

const port = process.env.E2E_PORT ?? "3100";
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;
const isCI = Boolean(process.env.CI);
// Opt-in production mode: build once and serve with `next start` instead of
// the dev server. Useful for measuring real production behaviour in E2E.
const isProduction = process.env.E2E_PRODUCTION === "1";

const serverEnv: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined) serverEnv[key] = value;
}
if (!process.env.E2E_BASE_URL) {
  // Keep tracking links and Better Auth on the same origin as the test server.
  serverEnv.APP_URL = baseURL;
  // Isolate the E2E dev server from a developer's running dev server.
  serverEnv.NEXT_DIST_DIR = ".next-e2e";
  // The dev server restarts when its heap passes 80% of the limit. A full
  // E2E run compiles many routes, so give it more headroom in dev mode.
  if (!isProduction && !serverEnv.NODE_OPTIONS) {
    serverEnv.NODE_OPTIONS = "--max-old-space-size=6144";
  }
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: isCI ? 1 : 0,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "playwright-report" }],
  ],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: isProduction
          ? `npm run build && npm run start -- --port ${port}`
          : `npm run dev -- --port ${port}`,
        url: baseURL,
        reuseExistingServer: isProduction ? false : !isCI,
        timeout: isProduction ? 300_000 : 180_000,
        env: serverEnv,
      },
});
