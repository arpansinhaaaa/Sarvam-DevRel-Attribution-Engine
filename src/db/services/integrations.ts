import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, integrations } from "@/db/schema";
import {
  decryptSecret,
  encryptSecret,
  hashToken,
  timingSafeEqualHex,
} from "@/lib/crypto";
import { generateOpaqueToken } from "@/lib/slugs";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";

export const INTEGRATION_PROVIDERS = [
  "webhook",
  "api_usage",
  "custom",
  "sdk",
  "github",
  "cowork",
  "simulator",
] as const;

export type IntegrationProvider = (typeof INTEGRATION_PROVIDERS)[number];

export class IntegrationNotFoundError extends Error {}
export class IntegrationValidationError extends Error {}

export async function createIntegration(input: {
  organisationId: string;
  actorUserId: string;
  provider: IntegrationProvider;
  name: string;
  allowedEventNames?: string[];
}): Promise<{ id: string; secret: string }> {
  const db = getDb();
  const secret = generateOpaqueToken(32);
  const secretHash = hashToken(secret);
  const encryptedSecret = encryptSecret(secret);
  const allowedEventNames =
    input.allowedEventNames && input.allowedEventNames.length > 0
      ? input.allowedEventNames
      : [...CANONICAL_EVENT_NAMES];

  return db.transaction(async (tx) => {
    const [integration] = await tx
      .insert(integrations)
      .values({
        organisationId: input.organisationId,
        provider: input.provider,
        name: input.name.trim(),
        status: "active",
        secretHash,
        encryptedSecret,
        allowedEventNames,
      })
      .returning({ id: integrations.id });

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "integration.created",
      resourceType: "integration",
      resourceId: integration.id,
      metadata: { provider: input.provider, name: input.name.trim() },
    });

    return { id: integration.id, secret };
  });
}

export type IntegrationListRow = {
  id: string;
  provider: string;
  name: string;
  status: string;
  lastEventAt: Date | null;
  createdAt: Date;
  allowedEventNames: string[];
  eventCount: number;
};

export async function listIntegrations(
  organisationId: string,
): Promise<IntegrationListRow[]> {
  const db = getDb();
  return db
    .select({
      id: integrations.id,
      provider: integrations.provider,
      name: integrations.name,
      status: integrations.status,
      lastEventAt: integrations.lastEventAt,
      createdAt: integrations.createdAt,
      allowedEventNames: integrations.allowedEventNames,
      eventCount: sql<number>`(
        select count(*)::int from canonical_events ce
        where ce.integration_id = "integrations"."id"
      )`,
    })
    .from(integrations)
    .where(eq(integrations.organisationId, organisationId))
    .orderBy(desc(integrations.createdAt));
}

export type IntegrationDetail = IntegrationListRow & {
  organisationId: string;
  revokedAt: Date | null;
};

export async function getIntegration(input: {
  organisationId: string;
  integrationId: string;
}): Promise<IntegrationDetail> {
  const db = getDb();
  const [row] = await db
    .select({
      id: integrations.id,
      organisationId: integrations.organisationId,
      provider: integrations.provider,
      name: integrations.name,
      status: integrations.status,
      lastEventAt: integrations.lastEventAt,
      createdAt: integrations.createdAt,
      revokedAt: integrations.revokedAt,
      allowedEventNames: integrations.allowedEventNames,
      eventCount: sql<number>`(
        select count(*)::int from canonical_events ce
        where ce.integration_id = "integrations"."id"
      )`,
    })
    .from(integrations)
    .where(
      and(
        eq(integrations.id, input.integrationId),
        eq(integrations.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!row) {
    throw new IntegrationNotFoundError(
      "Integration not found in this organisation.",
    );
  }
  return row;
}

export async function rotateIntegrationSecret(input: {
  organisationId: string;
  integrationId: string;
  actorUserId: string;
}): Promise<{ secret: string }> {
  const db = getDb();
  const secret = generateOpaqueToken(32);
  const secretHash = hashToken(secret);
  const encryptedSecret = encryptSecret(secret);

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(integrations)
      .set({ secretHash, encryptedSecret })
      .where(
        and(
          eq(integrations.id, input.integrationId),
          eq(integrations.organisationId, input.organisationId),
        ),
      )
      .returning({ id: integrations.id });
    if (!updated) {
      throw new IntegrationNotFoundError(
        "Integration not found in this organisation.",
      );
    }
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "integration.secret_rotated",
      resourceType: "integration",
      resourceId: input.integrationId,
      metadata: {},
    });
    return { secret };
  });
}

export async function revokeIntegration(input: {
  organisationId: string;
  integrationId: string;
  actorUserId: string;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(integrations)
      .set({ status: "revoked", revokedAt: new Date() })
      .where(
        and(
          eq(integrations.id, input.integrationId),
          eq(integrations.organisationId, input.organisationId),
        ),
      )
      .returning({ id: integrations.id });
    if (!updated) {
      throw new IntegrationNotFoundError(
        "Integration not found in this organisation.",
      );
    }
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "integration.revoked",
      resourceType: "integration",
      resourceId: input.integrationId,
      metadata: {},
    });
  });
}

export type WebhookIntegration = {
  id: string;
  organisationId: string;
  provider: string;
  name: string;
  allowedEventNames: string[];
  secret: string;
};

/**
 * Resolves an active integration and decrypts its secret for HMAC
 * verification. Returns null when the integration is missing or revoked.
 */
export async function getActiveWebhookIntegration(
  integrationId: string,
): Promise<WebhookIntegration | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: integrations.id,
      organisationId: integrations.organisationId,
      provider: integrations.provider,
      name: integrations.name,
      status: integrations.status,
      allowedEventNames: integrations.allowedEventNames,
      encryptedSecret: integrations.encryptedSecret,
      secretHash: integrations.secretHash,
    })
    .from(integrations)
    .where(eq(integrations.id, integrationId))
    .limit(1);
  if (!row || row.status !== "active") {
    return null;
  }
  if (!row.encryptedSecret) {
    return null;
  }
  return {
    id: row.id,
    organisationId: row.organisationId,
    provider: row.provider,
    name: row.name,
    allowedEventNames: row.allowedEventNames,
    secret: decryptSecret(row.encryptedSecret),
  };
}

/** Verifies a presented integration key against the stored hash. */
export async function verifyIntegrationKey(
  integrationId: string,
  presentedSecret: string,
): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ secretHash: integrations.secretHash, status: integrations.status })
    .from(integrations)
    .where(eq(integrations.id, integrationId))
    .limit(1);
  if (!row || row.status !== "active" || !row.secretHash) {
    return false;
  }
  return timingSafeEqualHex(hashToken(presentedSecret), row.secretHash);
}
