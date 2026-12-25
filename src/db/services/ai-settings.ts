import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, organisationAiSettings } from "@/db/schema";
import {
  DEFAULT_CHAT_MODEL_ID,
  DEFAULT_FALLBACK_CHAT_MODEL_ID,
  isChatModelId,
} from "@/lib/sarvam/models";

export class AiSettingsError extends Error {}

export type OrganisationAiSettings = {
  primaryChatModel: string;
  fallbackChatModel: string;
  updatedAt: Date | null;
};

export async function getOrganisationAiSettings(
  organisationId: string,
): Promise<OrganisationAiSettings> {
  const db = getDb();
  const [row] = await db
    .select({
      primaryChatModel: organisationAiSettings.primaryChatModel,
      fallbackChatModel: organisationAiSettings.fallbackChatModel,
      updatedAt: organisationAiSettings.updatedAt,
    })
    .from(organisationAiSettings)
    .where(eq(organisationAiSettings.organisationId, organisationId))
    .limit(1);

  return {
    primaryChatModel: row?.primaryChatModel ?? DEFAULT_CHAT_MODEL_ID,
    fallbackChatModel:
      row?.fallbackChatModel ?? DEFAULT_FALLBACK_CHAT_MODEL_ID,
    updatedAt: row?.updatedAt ?? null,
  };
}

export async function saveOrganisationAiSettings(input: {
  organisationId: string;
  actorUserId: string;
  primaryChatModel: string;
  fallbackChatModel: string;
}): Promise<OrganisationAiSettings> {
  if (!isChatModelId(input.primaryChatModel)) {
    throw new AiSettingsError("Choose a supported primary chat model.");
  }
  if (!isChatModelId(input.fallbackChatModel)) {
    throw new AiSettingsError("Choose a supported fallback chat model.");
  }

  const db = getDb();
  const now = new Date();
  await db.transaction(async (tx) => {
    await tx
      .insert(organisationAiSettings)
      .values({
        organisationId: input.organisationId,
        primaryChatModel: input.primaryChatModel,
        fallbackChatModel: input.fallbackChatModel,
        updatedByUserId: input.actorUserId,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: organisationAiSettings.organisationId,
        set: {
          primaryChatModel: input.primaryChatModel,
          fallbackChatModel: input.fallbackChatModel,
          updatedByUserId: input.actorUserId,
          updatedAt: now,
        },
      });
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "ai_settings.updated",
      resourceType: "organisation_ai_settings",
      resourceId: null,
      metadata: {
        primaryChatModel: input.primaryChatModel,
        fallbackChatModel: input.fallbackChatModel,
      },
    });
  });

  return {
    primaryChatModel: input.primaryChatModel,
    fallbackChatModel: input.fallbackChatModel,
    updatedAt: now,
  };
}
