import { and, count, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, integrations } from "@/db/schema";
import {
  decryptSecret,
  encryptSecret,
  hashToken,
  timingSafeEqualHex,
} from "@/lib/crypto";
import { logger } from "@/lib/logger";
import {
  defaultCustomConnectorConfig,
  decryptCustomConnectorConfig,
  encryptCustomConnectorConfig,
  resolveCustomConnectorConfig,
  sanitiseCustomConnectorConfig,
  type CustomConnectorConfig,
  type SanitisedCustomConnectorConfig,
} from "@/lib/connectors/adapter";
import {
  deriveIntegrationHealth,
  type IntegrationHealthStatus,
} from "@/lib/integration-health";
import {
  buildPaginationMeta,
  parsePagination,
  type PaginatedResult,
} from "@/lib/pagination";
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
  configuration?: CustomConnectorConfig;
}): Promise<{ id: string; secret: string }> {
  const db = getDb();
  const secret = generateOpaqueToken(32);
  const secretHash = hashToken(secret);
  const encryptedSecret = encryptSecret(secret);
  const allowedEventNames =
    input.allowedEventNames && input.allowedEventNames.length > 0
      ? input.allowedEventNames
      : [...CANONICAL_EVENT_NAMES];
  const configuration =
    input.configuration ??
    (input.provider === "custom" ? defaultCustomConnectorConfig() : null);
  const encryptedConfiguration = configuration
    ? encryptCustomConnectorConfig(configuration)
    : null;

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
        encryptedConfiguration,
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
  failureCount: number;
  lastError: string | null;
  lastErrorAt: Date | null;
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
      failureCount: integrations.failureCount,
      lastError: integrations.lastError,
      lastErrorAt: integrations.lastErrorAt,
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

export async function listIntegrationsPage(input: {
  organisationId: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<IntegrationListRow>> {
  const db = getDb();
  const { page, pageSize, offset } = parsePagination({
    page: input.page,
    pageSize: input.pageSize,
  });
  const where = eq(integrations.organisationId, input.organisationId);
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: integrations.id,
        provider: integrations.provider,
        name: integrations.name,
        status: integrations.status,
        lastEventAt: integrations.lastEventAt,
        failureCount: integrations.failureCount,
        lastError: integrations.lastError,
        lastErrorAt: integrations.lastErrorAt,
        createdAt: integrations.createdAt,
        allowedEventNames: integrations.allowedEventNames,
        eventCount: sql<number>`(
          select count(*)::int from canonical_events ce
          where ce.integration_id = "integrations"."id"
        )`,
      })
      .from(integrations)
      .where(where)
      .orderBy(desc(integrations.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ total: count() }).from(integrations).where(where),
  ]);
  const total = Number(totalRows[0]?.total ?? 0);
  return { rows, ...buildPaginationMeta({ total, page, pageSize }) };
}

export type IntegrationDetail = IntegrationListRow & {
  organisationId: string;
  revokedAt: Date | null;
  configuration: SanitisedCustomConnectorConfig | null;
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
      failureCount: integrations.failureCount,
      lastError: integrations.lastError,
      lastErrorAt: integrations.lastErrorAt,
      createdAt: integrations.createdAt,
      revokedAt: integrations.revokedAt,
      allowedEventNames: integrations.allowedEventNames,
      encryptedConfiguration: integrations.encryptedConfiguration,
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
  const { encryptedConfiguration, ...rest } = row;
  return {
    ...rest,
    configuration:
      row.provider === "custom"
        ? sanitiseCustomConnectorConfig(
            resolveCustomConnectorConfig(encryptedConfiguration),
          )
        : null,
  };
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
  configuration: CustomConnectorConfig | null;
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
      encryptedConfiguration: integrations.encryptedConfiguration,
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
    configuration: decryptCustomConnectorConfig(row.encryptedConfiguration),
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

export async function getIntegrationConfiguration(input: {
  organisationId: string;
  integrationId: string;
}): Promise<CustomConnectorConfig | null> {
  const db = getDb();
  const [row] = await db
    .select({ encryptedConfiguration: integrations.encryptedConfiguration })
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
  return decryptCustomConnectorConfig(row.encryptedConfiguration);
}

export async function updateIntegrationConfiguration(input: {
  organisationId: string;
  integrationId: string;
  actorUserId: string;
  configuration: CustomConnectorConfig;
}): Promise<SanitisedCustomConnectorConfig> {
  const db = getDb();
  const encryptedConfiguration = encryptCustomConnectorConfig(
    input.configuration,
  );
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(integrations)
      .set({ encryptedConfiguration })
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
      action: "integration.configuration_updated",
      resourceType: "integration",
      resourceId: input.integrationId,
      metadata: {
        authType: input.configuration.auth.type,
        mappingCount: input.configuration.eventMappings.length,
      },
    });
    return sanitiseCustomConnectorConfig(input.configuration);
  });
}

export async function setIntegrationStatus(input: {
  organisationId: string;
  integrationId: string;
  actorUserId: string;
  status: "active" | "inactive";
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ status: integrations.status })
      .from(integrations)
      .where(
        and(
          eq(integrations.id, input.integrationId),
          eq(integrations.organisationId, input.organisationId),
        ),
      )
      .limit(1);
    if (!existing) {
      throw new IntegrationNotFoundError(
        "Integration not found in this organisation.",
      );
    }
    if (existing.status === "revoked") {
      throw new IntegrationValidationError(
        "A revoked integration cannot be reactivated. Create a new integration instead.",
      );
    }
    await tx
      .update(integrations)
      .set({ status: input.status })
      .where(
        and(
          eq(integrations.id, input.integrationId),
          eq(integrations.organisationId, input.organisationId),
        ),
      );
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action:
        input.status === "active"
          ? "integration.activated"
          : "integration.deactivated",
      resourceType: "integration",
      resourceId: input.integrationId,
      metadata: {},
    });
  });
}

export type IntegrationHealth = {
  status: IntegrationHealthStatus;
  lastEventAt: Date | null;
  failureCount: number;
  lastError: string | null;
  lastErrorAt: Date | null;
  eventCount: number;
};

/**
 * Records a rejected webhook delivery for delivery health. Never throws so a
 * logging failure cannot turn a 4xx response into a 500.
 */
export async function recordIntegrationFailure(input: {
  integrationId: string;
  organisationId?: string;
  error: string;
}): Promise<void> {
  try {
    const db = getDb();
    const conditions = [eq(integrations.id, input.integrationId)];
    if (input.organisationId) {
      conditions.push(eq(integrations.organisationId, input.organisationId));
    }
    await db
      .update(integrations)
      .set({
        failureCount: sql`${integrations.failureCount} + 1`,
        lastError: input.error.slice(0, 500),
        lastErrorAt: new Date(),
      })
      .where(and(...conditions));
  } catch (error) {
    logger.error("Failed to record integration delivery failure", { error });
  }
}

export async function getIntegrationHealth(input: {
  organisationId: string;
  integrationId: string;
}): Promise<IntegrationHealth> {
  const db = getDb();
  const [row] = await db
    .select({
      status: integrations.status,
      lastEventAt: integrations.lastEventAt,
      failureCount: integrations.failureCount,
      lastError: integrations.lastError,
      lastErrorAt: integrations.lastErrorAt,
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
  return {
    status: deriveIntegrationHealth({
      status: row.status,
      lastEventAt: row.lastEventAt,
      failureCount: row.failureCount,
      lastErrorAt: row.lastErrorAt,
    }),
    lastEventAt: row.lastEventAt,
    failureCount: row.failureCount,
    lastError: row.lastError,
    lastErrorAt: row.lastErrorAt,
    eventCount: row.eventCount,
  };
}
