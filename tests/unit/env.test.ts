import { afterEach, describe, expect, it } from "vitest";
import { getServerEnv, isDatabaseConfigured } from "../../src/lib/env";

const touchedKeys = [
  "DATABASE_URL",
  "AUTH_SECRET",
  "GITHUB_CLIENT_ID",
  "SARVAM_API_KEY",
  "ENCRYPTION_KEY",
];

afterEach(() => {
  for (const key of touchedKeys) {
    delete process.env[key];
  }
});

describe("getServerEnv", () => {
  it("treats empty placeholder values as unset", () => {
    process.env.DATABASE_URL = "";
    process.env.GITHUB_CLIENT_ID = "";
    process.env.SARVAM_API_KEY = "";
    process.env.ENCRYPTION_KEY = "";

    const env = getServerEnv();

    expect(env.DATABASE_URL).toBeUndefined();
    expect(env.GITHUB_CLIENT_ID).toBeUndefined();
    expect(env.SARVAM_API_KEY).toBeUndefined();
    expect(env.ENCRYPTION_KEY).toBeUndefined();
    expect(env.APP_URL).toBe("http://localhost:3000");
  });

  it("reads configured values", () => {
    process.env.DATABASE_URL = "postgres://example-host/db";

    const env = getServerEnv();

    expect(env.DATABASE_URL).toBe("postgres://example-host/db");
    expect(isDatabaseConfigured()).toBe(true);
  });

  it("reports no database when DATABASE_URL is absent", () => {
    expect(isDatabaseConfigured()).toBe(false);
    expect(getServerEnv().DATABASE_URL).toBeUndefined();
  });
});
