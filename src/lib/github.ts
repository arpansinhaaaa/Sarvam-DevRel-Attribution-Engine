import { timingSafeEqualHex } from "@/lib/crypto";
import { generateOpaqueToken } from "@/lib/slugs";

export const GITHUB_SCOPES = ["read:user", "public_repo"] as const;

export const GITHUB_EVENT_NAMES = [
  "github_repository_linked",
  "github_commit_observed",
  "github_pull_request_observed",
  "github_release_observed",
] as const;

export type GitHubUser = {
  id: number;
  login: string;
  name: string | null;
  avatarUrl: string | null;
};

export type GitHubRepository = {
  id: string;
  fullName: string;
  htmlUrl: string;
  description: string | null;
  defaultBranch: string | null;
  isPrivate: boolean;
  isDemo: boolean;
  updatedAt: string | null;
};

export type GitHubActivityItem = {
  eventName:
    | "github_commit_observed"
    | "github_pull_request_observed"
    | "github_release_observed";
  externalId: string;
  occurredAt: string;
  metadata: Record<string, string | number | boolean | null>;
};

export function isGitHubConfigured(): boolean {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  return Boolean(
    clientId && clientId.length > 0 && clientSecret && clientSecret.length > 0,
  );
}

export function getGitHubRedirectUri(appUrl: string): string {
  return `${appUrl.replace(/\/$/, "")}/api/integrations/github/callback`;
}

export function buildGitHubAuthorizeUrl(input: {
  clientId: string;
  redirectUri: string;
  state: string;
}): string {
  const params = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    scope: GITHUB_SCOPES.join(" "),
    state: input.state,
    allow_signup: "true",
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export function generateOAuthState(): string {
  return generateOpaqueToken(16);
}

export function isValidOAuthState(
  cookieState: string | undefined,
  queryState: string | undefined,
): boolean {
  if (!cookieState || !queryState) return false;
  return timingSafeEqualHex(cookieState, queryState);
}

const GITHUB_API_HEADERS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "devrel-attribution-engine",
};

const GITHUB_TIMEOUT_MS = 10_000;

export async function exchangeGitHubCode(input: {
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
}): Promise<string> {
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: input.clientId,
      client_secret: input.clientSecret,
      code: input.code,
      redirect_uri: input.redirectUri,
    }),
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`GitHub token exchange failed (${response.status}).`);
  }
  const body = (await response.json()) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  };
  if (!body.access_token) {
    throw new Error(
      body.error_description ?? body.error ?? "GitHub did not return a token.",
    );
  }
  return body.access_token;
}

export async function fetchGitHubUser(token: string): Promise<GitHubUser> {
  const response = await fetch("https://api.github.com/user", {
    headers: { ...GITHUB_API_HEADERS, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`GitHub user lookup failed (${response.status}).`);
  }
  const body = (await response.json()) as {
    id: number;
    login: string;
    name: string | null;
    avatar_url: string | null;
  };
  return {
    id: body.id,
    login: body.login,
    name: body.name,
    avatarUrl: body.avatar_url,
  };
}

export async function fetchGitHubRepositories(
  token: string,
): Promise<GitHubRepository[]> {
  const response = await fetch(
    "https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member",
    {
      headers: { ...GITHUB_API_HEADERS, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    },
  );
  if (!response.ok) {
    throw new Error(`GitHub repository lookup failed (${response.status}).`);
  }
  const body = (await response.json()) as Array<{
    id: number;
    full_name: string;
    html_url: string;
    description: string | null;
    default_branch: string | null;
    private: boolean;
    updated_at: string | null;
  }>;
  return body.map((repo) => ({
    id: String(repo.id),
    fullName: repo.full_name,
    htmlUrl: repo.html_url,
    description: repo.description,
    defaultBranch: repo.default_branch,
    isPrivate: repo.private,
    isDemo: false,
    updatedAt: repo.updated_at,
  }));
}

export async function fetchGitHubRepository(
  token: string,
  fullName: string,
): Promise<GitHubRepository> {
  const response = await fetch(`https://api.github.com/repos/${fullName}`, {
    headers: { ...GITHUB_API_HEADERS, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`GitHub repository lookup failed (${response.status}).`);
  }
  const repo = (await response.json()) as {
    id: number;
    full_name: string;
    html_url: string;
    description: string | null;
    default_branch: string | null;
    private: boolean;
    updated_at: string | null;
  };
  return {
    id: String(repo.id),
    fullName: repo.full_name,
    htmlUrl: repo.html_url,
    description: repo.description,
    defaultBranch: repo.default_branch,
    isPrivate: repo.private,
    isDemo: false,
    updatedAt: repo.updated_at,
  };
}

/**
 * Fetches recent commit, pull request and release metadata. This is
 * evidence of repository activity, not proof of project quality.
 */
export async function fetchGitHubActivity(
  token: string,
  fullName: string,
): Promise<GitHubActivityItem[]> {
  const headers = { ...GITHUB_API_HEADERS, Authorization: `Bearer ${token}` };
  const signal = AbortSignal.timeout(GITHUB_TIMEOUT_MS);
  const [commitsRes, pullsRes, releasesRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${fullName}/commits?per_page=10`, {
      headers,
      signal,
    }),
    fetch(
      `https://api.github.com/repos/${fullName}/pulls?state=all&per_page=10&sort=updated&direction=desc`,
      { headers, signal },
    ),
    fetch(`https://api.github.com/repos/${fullName}/releases?per_page=5`, {
      headers,
      signal,
    }),
  ]);

  const items: GitHubActivityItem[] = [];
  if (commitsRes.ok) {
    const commits = (await commitsRes.json()) as Array<{
      sha: string;
      commit: { author?: { date?: string } };
    }>;
    for (const commit of commits) {
      items.push({
        eventName: "github_commit_observed",
        externalId: `gh_commit_${commit.sha}`,
        occurredAt: commit.commit.author?.date ?? new Date().toISOString(),
        metadata: { repository: fullName, provider: "github" },
      });
    }
  }
  if (pullsRes.ok) {
    const pulls = (await pullsRes.json()) as Array<{
      id: number;
      updated_at?: string;
    }>;
    for (const pull of pulls) {
      items.push({
        eventName: "github_pull_request_observed",
        externalId: `gh_pr_${pull.id}`,
        occurredAt: pull.updated_at ?? new Date().toISOString(),
        metadata: { repository: fullName, provider: "github" },
      });
    }
  }
  if (releasesRes.ok) {
    const releases = (await releasesRes.json()) as Array<{
      id: number;
      published_at?: string;
    }>;
    for (const release of releases) {
      items.push({
        eventName: "github_release_observed",
        externalId: `gh_release_${release.id}`,
        occurredAt: release.published_at ?? new Date().toISOString(),
        metadata: { repository: fullName, provider: "github" },
      });
    }
  }
  return items;
}

/** Clearly labelled demo repositories used when OAuth is not configured. */
export const DEMO_GITHUB_REPOSITORIES: GitHubRepository[] = [
  {
    id: "demo-1",
    fullName: "demo-org/sarvam-voice-notes-demo",
    htmlUrl: "https://github.com/demo-org/sarvam-voice-notes-demo",
    description: "Demo repository: voice note transcription starter",
    defaultBranch: "main",
    isPrivate: false,
    isDemo: true,
    updatedAt: null,
  },
  {
    id: "demo-2",
    fullName: "demo-org/india-geo-explorer",
    htmlUrl: "https://github.com/demo-org/india-geo-explorer",
    description: "Demo repository: India state and city explorer",
    defaultBranch: "main",
    isPrivate: false,
    isDemo: true,
    updatedAt: null,
  },
  {
    id: "demo-3",
    fullName: "demo-org/attribution-webhook-sample",
    htmlUrl: "https://github.com/demo-org/attribution-webhook-sample",
    description: "Demo repository: signed webhook ingestion sample",
    defaultBranch: "main",
    isPrivate: false,
    isDemo: true,
    updatedAt: null,
  },
];

/** Deterministic demo activity for a demo repository. */
export function buildDemoGitHubActivity(
  fullName: string,
  nowMs: number = Date.now(),
): GitHubActivityItem[] {
  const day = 86_400_000;
  return [
    {
      eventName: "github_commit_observed",
      externalId: `demo_commit_${fullName}_1`,
      occurredAt: new Date(nowMs - 6 * day).toISOString(),
      metadata: { repository: fullName, provider: "github", test: true },
    },
    {
      eventName: "github_commit_observed",
      externalId: `demo_commit_${fullName}_2`,
      occurredAt: new Date(nowMs - 4 * day).toISOString(),
      metadata: { repository: fullName, provider: "github", test: true },
    },
    {
      eventName: "github_pull_request_observed",
      externalId: `demo_pr_${fullName}_1`,
      occurredAt: new Date(nowMs - 3 * day).toISOString(),
      metadata: { repository: fullName, provider: "github", test: true },
    },
    {
      eventName: "github_release_observed",
      externalId: `demo_release_${fullName}_1`,
      occurredAt: new Date(nowMs - 1 * day).toISOString(),
      metadata: { repository: fullName, provider: "github", test: true },
    },
  ];
}
