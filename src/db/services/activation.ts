import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { activationDefinitions, auditLogs } from "@/db/schema";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";

export class ActivationDefinitionError extends Error {}
export class ActivationDefinitionNotFoundError extends Error {}

export type ActivationDefinitionRow = {
  id: string;
  organisationId: string;
  name: string;
  requiredEvents: string[];
  supportingEvents: string[];
  timeWindowDays: number;
  builderCriteria: Record<string, unknown> | null;
  retentionCriteria: Record<string, unknown> | null;
  verificationRules: Record<string, unknown> | null;
  createdAt: Date;
};

function validateEventNames(events: string[], label: string): string[] {
  const allowed = new Set<string>(CANONICAL_EVENT_NAMES);
  const cleaned = Array.from(new Set(events.map((event) => event.trim())));
  for (const event of cleaned) {
    if (!allowed.has(event)) {
      throw new ActivationDefinitionError(
        `${label} contains an unknown event name: ${event}.`,
      );
    }
  }
  return cleaned;
}

export async function listActivationDefinitions(
  organisationId: string,
): Promise<ActivationDefinitionRow[]> {
  const db = getDb();
  return db
    .select({
      id: activationDefinitions.id,
      organisationId: activationDefinitions.organisationId,
      name: activationDefinitions.name,
      requiredEvents: activationDefinitions.requiredEvents,
      supportingEvents: activationDefinitions.supportingEvents,
      timeWindowDays: activationDefinitions.timeWindowDays,
      builderCriteria: activationDefinitions.builderCriteria,
      retentionCriteria: activationDefinitions.retentionCriteria,
      verificationRules: activationDefinitions.verificationRules,
      createdAt: activationDefinitions.createdAt,
    })
    .from(activationDefinitions)
    .where(eq(activationDefinitions.organisationId, organisationId))
    .orderBy(desc(activationDefinitions.createdAt));
}

export async function createActivationDefinition(input: {
  organisationId: string;
  actorUserId: string;
  name: string;
  requiredEvents: string[];
  supportingEvents?: string[];
  timeWindowDays?: number;
  builderCriteria?: Record<string, unknown> | null;
  retentionCriteria?: Record<string, unknown> | null;
  verificationRules?: Record<string, unknown> | null;
}): Promise<{ id: string }> {
  const db = getDb();
  const requiredEvents = validateEventNames(
    input.requiredEvents,
    "Required events",
  );
  if (requiredEvents.length === 0) {
    throw new ActivationDefinitionError(
      "Select at least one required activation event.",
    );
  }
  const supportingEvents = validateEventNames(
    input.supportingEvents ?? [],
    "Supporting events",
  );
  const timeWindowDays = input.timeWindowDays ?? 30;
  if (timeWindowDays < 1 || timeWindowDays > 365) {
    throw new ActivationDefinitionError(
      "Time window must be between 1 and 365 days.",
    );
  }

  return db.transaction(async (tx) => {
    const [definition] = await tx
      .insert(activationDefinitions)
      .values({
        organisationId: input.organisationId,
        name: input.name.trim(),
        requiredEvents,
        supportingEvents,
        timeWindowDays,
        builderCriteria: input.builderCriteria ?? null,
        retentionCriteria: input.retentionCriteria ?? null,
        verificationRules: input.verificationRules ?? null,
      })
      .returning({ id: activationDefinitions.id });
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "activation_definition.created",
      resourceType: "activation_definition",
      resourceId: definition.id,
      metadata: { name: input.name.trim(), requiredEvents, timeWindowDays },
    });
    return { id: definition.id };
  });
}

export async function updateActivationDefinition(input: {
  organisationId: string;
  definitionId: string;
  actorUserId: string;
  name?: string;
  requiredEvents?: string[];
  supportingEvents?: string[];
  timeWindowDays?: number;
  builderCriteria?: Record<string, unknown> | null;
  retentionCriteria?: Record<string, unknown> | null;
  verificationRules?: Record<string, unknown> | null;
}): Promise<void> {
  const db = getDb();
  const updates: Record<string, unknown> = {};
  const changed: string[] = [];
  if (input.name !== undefined) {
    updates.name = input.name.trim();
    changed.push("name");
  }
  if (input.requiredEvents !== undefined) {
    const requiredEvents = validateEventNames(
      input.requiredEvents,
      "Required events",
    );
    if (requiredEvents.length === 0) {
      throw new ActivationDefinitionError(
        "Select at least one required activation event.",
      );
    }
    updates.requiredEvents = requiredEvents;
    changed.push("requiredEvents");
  }
  if (input.supportingEvents !== undefined) {
    updates.supportingEvents = validateEventNames(
      input.supportingEvents,
      "Supporting events",
    );
    changed.push("supportingEvents");
  }
  if (input.timeWindowDays !== undefined) {
    if (input.timeWindowDays < 1 || input.timeWindowDays > 365) {
      throw new ActivationDefinitionError(
        "Time window must be between 1 and 365 days.",
      );
    }
    updates.timeWindowDays = input.timeWindowDays;
    changed.push("timeWindowDays");
  }
  if (input.builderCriteria !== undefined) {
    updates.builderCriteria = input.builderCriteria;
    changed.push("builderCriteria");
  }
  if (input.retentionCriteria !== undefined) {
    updates.retentionCriteria = input.retentionCriteria;
    changed.push("retentionCriteria");
  }
  if (input.verificationRules !== undefined) {
    updates.verificationRules = input.verificationRules;
    changed.push("verificationRules");
  }

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(activationDefinitions)
      .set(updates)
      .where(
        and(
          eq(activationDefinitions.id, input.definitionId),
          eq(activationDefinitions.organisationId, input.organisationId),
        ),
      )
      .returning({ id: activationDefinitions.id });
    if (!updated) {
      throw new ActivationDefinitionNotFoundError(
        "Activation definition not found in this organisation.",
      );
    }
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "activation_definition.updated",
      resourceType: "activation_definition",
      resourceId: input.definitionId,
      metadata: { changed },
    });
  });
}
