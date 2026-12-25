import { afterEach, describe, expect, it } from "vitest";
import {
  buildDemoGitHubActivity,
  buildGitHubAuthorizeUrl,
  DEMO_GITHUB_REPOSITORIES,
  getGitHubRedirectUri,
  isGitHubConfigured,
  isValidOAuthState,
} from "../../src/lib/github";

const touchedKeys = ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"];

afterEach(() => {
  for (const key of touchedKeys) {
    delete process.env[key];
  }
});

describe("GitHub OAuth helpers", () => {
  it("builds an authorize URL with minimum scopes and state", () => {
    const url = new URL(
      buildGitHubAuthorizeUrl({
        clientId: "client-123",
        redirectUri: "http://localhost:3000/api/integrations/github/callback",
        state: "state-abc",
      }),
    );
    expect(url.origin).toBe("https://github.com");
    expect(url.pathname).toBe("/login/oauth/authorize");
    expect(url.searchParams.get("client_id")).toBe("client-123");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "http://localhost:3000/api/integrations/github/callback",
    );
    expect(url.searchParams.get("scope")).toBe("read:user public_repo");
    expect(url.searchParams.get("state")).toBe("state-abc");
  });

  it("builds the callback URL from the app URL", () => {
    expect(getGitHubRedirectUri("http://localhost:3000/")).toBe(
      "http://localhost:3000/api/integrations/github/callback",
    );
  });

  it("validates matching OAuth state and rejects mismatches", () => {
    expect(isValidOAuthState("abcd", "abcd")).toBe(true);
    expect(isValidOAuthState("abcd", "abce")).toBe(false);
    expect(isValidOAuthState(undefined, "abcd")).toBe(false);
    expect(isValidOAuthState("abcd", undefined)).toBe(false);
  });

  it("reports whether GitHub OAuth credentials are configured", () => {
    expect(isGitHubConfigured()).toBe(false);
    process.env.GITHUB_CLIENT_ID = "client";
    process.env.GITHUB_CLIENT_SECRET = "secret";
    expect(isGitHubConfigured()).toBe(true);
  });
});

describe("GitHub demo mode", () => {
  it("marks every demo repository as demo data", () => {
    expect(DEMO_GITHUB_REPOSITORIES.length).toBeGreaterThan(0);
    expect(DEMO_GITHUB_REPOSITORIES.every((repo) => repo.isDemo)).toBe(true);
  });

  it("builds deterministic labelled demo activity", () => {
    const now = 1_800_000_000_000;
    const activity = buildDemoGitHubActivity("demo-org/repo", now);
    expect(activity.map((item) => item.eventName)).toEqual([
      "github_commit_observed",
      "github_commit_observed",
      "github_pull_request_observed",
      "github_release_observed",
    ]);
    expect(activity.every((item) => item.metadata.test === true)).toBe(true);
    expect(activity[0]?.occurredAt).toBe(
      new Date(now - 6 * 86_400_000).toISOString(),
    );
  });
});
