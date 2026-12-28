import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  githubRepositories,
  integrations,
  participants,
} from "@/db/schema";
import { bumpAnalyticsVersion } from "@/lib/analytics-cache";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import {
  buildDemoGitHubActivity,
  fetchGitHubActivity,
  GITHUB_EVENT_NAMES,
  type GitHubActivityItem,
  type GitHubRepository,
  type GitHubUser,
} from "@/lib/github";
import { ingestCanonicalEvents } from "@/db/services/telemetry";

export class GitHubNotFoundError extends Error {}

type StoredGitHubConfig = {
  accessToken?: string;
  githubUserId?: string;
  githubLogin?: string;
  avatarUrl?: string | null;
  scopes?: string[];
  demo: boolean;
};

export type GitHubConnection = {
  integrationId: string;
  name: string;
  status: string;
  lastEventAt: Date | null;
  createdAt: Date;
  demo: boolean;
  githubLogin: string | null;
  avatarUrl: string | null;
  scopes: string[];
};

function parseConfig(encrypted: string | null): StoredGitHubConfig | null {
  if (!encrypted) return null;
  try {
    return JSON.parse(decryptSecret(encrypted)) as StoredGitHubConfig;
  } catch {
    return null;
  }
}

async function revokeActiveGitHubIntegrations(
  tx: Parameters<
    Parameters<ReturnType<typeof getDb>["transaction"]>[0]
  >[0],
  organisationId: string,
) {
  await tx
    .update(integrations)
    .set({ status: "revoked", revokedAt: new Date() })
    .where(
      and(
        eq(integrations.organisationId, organisationId),
        eq(integrations.provider, "github"),
        eq(integrations.status, "active"),
      ),
    );
}

export async function getGitHubConnection(
  organisationId: string,
): Promise<GitHubConnection | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: integrations.id,
      name: integrations.name,
      status: integrations.status,
      lastEventAt: integrations.lastEventAt,
      createdAt: integrations.createdAt,
      encryptedConfiguration: integrations.encryptedConfiguration,
    })
    .from(integrations)
    .where(
      and(
        eq(integrations.organisationId, organisationId),
        eq(integrations.provider, "github"),
        eq(integrations.status, "active"),
      ),
    )
    .orderBy(desc(integrations.createdAt))
    .limit(1);
  if (!row) return null;
  const config = parseConfig(row.encryptedConfiguration);
  return {
    integrationId: row.id,
    name: row.name,
    status: row.status,
    lastEventAt: row.lastEventAt,
    createdAt: row.createdAt,
    demo: config?.demo ?? false,
    githubLogin: config?.githubLogin ?? null,
    avatarUrl: config?.avatarUrl ?? null,
    scopes: config?.scopes ?? [],
  };
}

/** Server-only access token lookup. Never send this to the browser. */
export async function getGitHubAccessToken(
  organisationId: string,
): Promise<string | null> {
  const db = getDb();
  const [row] = await db
    .select({ encryptedConfiguration: integrations.encryptedConfiguration })
    .from(integrations)
    .where(
      and(
        eq(integrations.organisationId, organisationId),
        eq(integrations.provider, "github"),
        eq(integrations.status, "active"),
      ),
    )
    .orderBy(desc(integrations.createdAt))
    .limit(1);
  if (!row) return null;
  const config = parseConfig(row.encryptedConfiguration);
  if (!config || config.demo) return null;
  return config.accessToken ?? null;
}

export async function saveGitHubConnection(input: {
  organisationId: string;
  actorUserId: string;
  accessToken: string;
  githubUser: GitHubUser;
  scopes: string[];
}): Promise<{ integrationId: string }> {
  const db = getDb();
  const config: StoredGitHubConfig = {
    accessToken: input.accessToken,
    githubUserId: String(input.githubUser.id),
    githubLogin: input.githubUser.login,
    avatarUrl: input.githubUser.avatarUrl,
    scopes: input.scopes,
    demo: false,
  };
  const encryptedConfiguration = encryptSecret(JSON.stringify(config));

  return db.transaction(async (tx) => {
    await revokeActiveGitHubIntegrations(tx, input.organisationId);
    const [integration] = await tx
      .insert(integrations)
      .values({
        organisationId: input.organisationId,
        provider: "github",
        name: `GitHub (${input.githubUser.login})`,
        status: "active",
        encryptedConfiguration,
        allowedEventNames: [...GITHUB_EVENT_NAMES],
      })
      .returning({ id: integrations.id });
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "github.connected",
      resourceType: "integration",
      resourceId: integration.id,
      metadata: { githubLogin: input.githubUser.login },
    });
    return { integrationId: integration.id };
  });
}

export async function createDemoGitHubConnection(input: {
  organisationId: string;
  actorUserId: string;
}): Promise<{ integrationId: string }> {
  const db = getDb();
  const config: StoredGitHubConfig = {
    githubLogin: "demo-mode",
    scopes: [],
    demo: true,
  };
  const encryptedConfiguration = encryptSecret(JSON.stringify(config));

  return db.transaction(async (tx) => {
    await revokeActiveGitHubIntegrations(tx, input.organisationId);
    const [integration] = await tx
      .insert(integrations)
      .values({
        organisationId: input.organisationId,
        provider: "github",
        name: "GitHub demo mode",
        status: "active",
        encryptedConfiguration,
        allowedEventNames: [...GITHUB_EVENT_NAMES],
      })
      .returning({ id: integrations.id });
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "github.demo_connected",
      resourceType: "integration",
      resourceId: integration.id,
      metadata: { demo: true },
    });
    return { integrationId: integration.id };
  });
}

export async function disconnectGitHub(input: {
  organisationId: string;
  actorUserId: string;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    await revokeActiveGitHubIntegrations(tx, input.organisationId);
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "github.disconnected",
      resourceType: "integration",
      resourceId: null,
      metadata: {},
    });
  });
}

export type LinkedRepositoryRow = {
  id: string;
  integrationId: string;
  participantId: string | null;
  githubRepoId: string;
  fullName: string;
  htmlUrl: string | null;
  description: string | null;
  defaultBranch: string | null;
  isPrivate: boolean;
  isDemo: boolean;
  linkedAt: Date;
  lastSyncedAt: Date | null;
};

export async function listLinkedRepositories(
  organisationId: string,
): Promise<LinkedRepositoryRow[]> {
  const db = getDb();
  return db
    .select({
      id: githubRepositories.id,
      integrationId: githubRepositories.integrationId,
      participantId: githubRepositories.participantId,
      githubRepoId: githubRepositories.githubRepoId,
      fullName: githubRepositories.fullName,
      htmlUrl: githubRepositories.htmlUrl,
      description: githubRepositories.description,
      defaultBranch: githubRepositories.defaultBranch,
      isPrivate: githubRepositories.isPrivate,
      isDemo: githubRepositories.isDemo,
      linkedAt: githubRepositories.linkedAt,
      lastSyncedAt: githubRepositories.lastSyncedAt,
    })
    .from(githubRepositories)
    .where(eq(githubRepositories.organisationId, organisationId))
    .orderBy(desc(githubRepositories.linkedAt));
}

export async function linkGitHubRepository(input: {
  organisationId: string;
  integrationId: string;
  actorUserId: string;
  repository: GitHubRepository;
  participantId?: string | null;
}): Promise<{ id: string }> {
  const db = getDb();
  return db.transaction(async (tx) => {
    if (input.participantId) {
      const [participant] = await tx
        .select({ id: participants.id })
        .from(participants)
        .where(
          and(
            eq(participants.id, input.participantId),
            eq(participants.organisationId, input.organisationId),
          ),
        )
        .limit(1);
      if (!participant) {
        throw new GitHubNotFoundError(
          "Participant not found in this organisation.",
        );
      }
    }
    const [repo] = await tx
      .insert(githubRepositories)
      .values({
        organisationId: input.organisationId,
        integrationId: input.integrationId,
        participantId: input.participantId ?? null,
        githubRepoId: input.repository.id,
        fullName: input.repository.fullName,
        htmlUrl: input.repository.htmlUrl,
        description: input.repository.description,
        defaultBranch: input.repository.defaultBranch,
        isPrivate: input.repository.isPrivate,
        isDemo: input.repository.isDemo,
        linkedByUserId: input.actorUserId,
        lastSyncedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          githubRepositories.organisationId,
          githubRepositories.githubRepoId,
        ],
        set: {
          integrationId: input.integrationId,
          participantId: input.participantId ?? null,
          fullName: input.repository.fullName,
          htmlUrl: input.repository.htmlUrl,
          description: input.repository.description,
          defaultBranch: input.repository.defaultBranch,
          isPrivate: input.repository.isPrivate,
          isDemo: input.repository.isDemo,
          linkedByUserId: input.actorUserId,
          linkedAt: new Date(),
          lastSyncedAt: new Date(),
        },
      })
      .returning({ id: githubRepositories.id });

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "github.repository_linked",
      resourceType: "github_repository",
      resourceId: repo.id,
      metadata: {
        fullName: input.repository.fullName,
        demo: input.repository.isDemo,
      },
    });
    await bumpAnalyticsVersion(input.organisationId);
    return { id: repo.id };
  });
}

export async function unlinkGitHubRepository(input: {
  organisationId: string;
  repositoryId: string;
  actorUserId: string;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(githubRepositories)
      .where(
        and(
          eq(githubRepositories.id, input.repositoryId),
          eq(githubRepositories.organisationId, input.organisationId),
        ),
      )
      .returning({ id: githubRepositories.id });
    if (!deleted) {
      throw new GitHubNotFoundError(
        "Linked repository not found in this organisation.",
      );
    }
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "github.repository_unlinked",
      resourceType: "github_repository",
      resourceId: input.repositoryId,
      metadata: {},
    });
  });
  await bumpAnalyticsVersion(input.organisationId);
}

function activityToCanonical(input: {
  repository: GitHubRepository;
  participantId: string | null;
  demo: boolean;
  activity: GitHubActivityItem[];
}) {
  const now = new Date().toISOString();
  const events = [
    {
      eventId: `gh_repo_linked_${input.repository.id}`,
      eventName: "github_repository_linked" as const,
      participantId: input.participantId ?? undefined,
      occurredAt: now,
      environment: input.demo ? ("demo" as const) : ("production" as const),
      metadata: {
        repository: input.repository.fullName,
        provider: "github",
        ...(input.demo ? { test: true } : {}),
      },
    },
    ...input.activity.map((item) => ({
      eventId: item.externalId,
      eventName: item.eventName,
      participantId: input.participantId ?? undefined,
      occurredAt: item.occurredAt,
      environment: input.demo ? ("demo" as const) : ("production" as const),
      metadata: item.metadata,
    })),
  ];
  return events;
}

export async function ingestRepositoryActivity(input: {
  organisationId: string;
  integrationId: string;
  repository: GitHubRepository;
  participantId?: string | null;
  demo: boolean;
}): Promise<{ accepted: number; duplicates: number }> {
  let activity: GitHubActivityItem[];
  if (input.demo) {
    activity = buildDemoGitHubActivity(input.repository.fullName);
  } else {
    const token = await getGitHubAccessToken(input.organisationId);
    if (!token) {
      throw new GitHubNotFoundError(
        "GitHub is not connected with a live token.",
      );
    }
    activity = await fetchGitHubActivity(token, input.repository.fullName);
  }

  const events = activityToCanonical({
    repository: input.repository,
    participantId: input.participantId ?? null,
    demo: input.demo,
    activity,
  });
  const result = await ingestCanonicalEvents({
    organisationId: input.organisationId,
    sourceType: input.demo ? "simulated" : "integration",
    verificationStatus: input.demo ? "simulated" : "integration_verified",
    integrationId: input.integrationId,
    events,
  });
  return { accepted: result.accepted, duplicates: result.duplicates };
}

export async function syncLinkedRepository(input: {
  organisationId: string;
  repositoryId: string;
  actorUserId: string;
}): Promise<{ accepted: number; duplicates: number }> {
  const db = getDb();
  const [repo] = await db
    .select()
    .from(githubRepositories)
    .where(
      and(
        eq(githubRepositories.id, input.repositoryId),
        eq(githubRepositories.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!repo) {
    throw new GitHubNotFoundError(
      "Linked repository not found in this organisation.",
    );
  }
  const result = await ingestRepositoryActivity({
    organisationId: input.organisationId,
    integrationId: repo.integrationId,
    repository: {
      id: repo.githubRepoId,
      fullName: repo.fullName,
      htmlUrl: repo.htmlUrl ?? "",
      description: repo.description,
      defaultBranch: repo.defaultBranch,
      isPrivate: repo.isPrivate,
      isDemo: repo.isDemo,
      updatedAt: null,
    },
    participantId: repo.participantId,
    demo: repo.isDemo,
  });
  await db
    .update(githubRepositories)
    .set({ lastSyncedAt: new Date() })
    .where(eq(githubRepositories.id, repo.id));
  await db.insert(auditLogs).values({
    organisationId: input.organisationId,
    actorUserId: input.actorUserId,
    action: "github.repository_synced",
    resourceType: "github_repository",
    resourceId: repo.id,
    metadata: { accepted: result.accepted, duplicates: result.duplicates },
  });
  return result;
}
