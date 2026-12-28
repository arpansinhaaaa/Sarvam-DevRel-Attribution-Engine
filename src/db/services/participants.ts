import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  canonicalEvents,
  consents,
  deletionAuditLogs,
  githubRepositories,
  identityLinks,
  participants,
  referralRelationships,
} from "@/db/schema";

import { bumpAnalyticsVersion } from "@/lib/analytics-cache";

export type ParticipantRemovalMode = "delete" | "anonymise";

export class ParticipantRemovalError extends Error {
  constructor(
    message: string,
    public readonly code: "not_found",
  ) {
    super(message);
  }
}

/**
 * Removes a developer from an organisation.
 *
 * - anonymise: clears personal fields on the participant and unlinks the
 *   participant from events, repositories, consents and referrals. The
 *   participant row stays so aggregate counts remain consistent.
 * - delete: clears the same links, removes consent rows, then deletes the
 *   participant. Dependent rows with ON DELETE CASCADE are removed by the
 *   database.
 *
 * Both modes write an organisation audit log and an immutable deletion audit
 * record that survives later organisation deletion.
 */
export async function removeParticipant(input: {
  organisationId: string;
  participantId: string;
  actorUserId: string;
  mode: ParticipantRemovalMode;
}): Promise<{ mode: ParticipantRemovalMode; participantId: string }> {
  const db = getDb();
  const [participant] = await db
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
    throw new ParticipantRemovalError(
      "Developer not found in this organisation.",
      "not_found",
    );
  }

  const action =
    input.mode === "delete" ? "participant.deleted" : "participant.anonymised";

  await db.transaction(async (tx) => {
    if (input.mode === "anonymise") {
      await tx
        .update(participants)
        .set({
          displayName: null,
          emailProtected: null,
          externalSubjectId: null,
        })
        .where(
          and(
            eq(participants.id, input.participantId),
            eq(participants.organisationId, input.organisationId),
          ),
        );
      await tx
        .update(consents)
        .set({ participantId: null })
        .where(
          and(
            eq(consents.organisationId, input.organisationId),
            eq(consents.participantId, input.participantId),
          ),
        );
    } else {
      // identity_links.consent_id references consents without a cascade, so
      // remove the links before deleting the consent rows.
      await tx
        .delete(identityLinks)
        .where(
          and(
            eq(identityLinks.organisationId, input.organisationId),
            eq(identityLinks.participantId, input.participantId),
          ),
        );
      await tx
        .delete(consents)
        .where(
          and(
            eq(consents.organisationId, input.organisationId),
            eq(consents.participantId, input.participantId),
          ),
        );
    }

    // These foreign keys do not cascade, so unlink them in both modes.
    await tx
      .update(canonicalEvents)
      .set({ participantId: null })
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          eq(canonicalEvents.participantId, input.participantId),
        ),
      );
    await tx
      .update(githubRepositories)
      .set({ participantId: null })
      .where(
        and(
          eq(githubRepositories.organisationId, input.organisationId),
          eq(githubRepositories.participantId, input.participantId),
        ),
      );
    await tx
      .update(referralRelationships)
      .set({ referrerParticipantId: null })
      .where(
        and(
          eq(referralRelationships.organisationId, input.organisationId),
          eq(referralRelationships.referrerParticipantId, input.participantId),
        ),
      );

    if (input.mode === "delete") {
      await tx
        .delete(participants)
        .where(
          and(
            eq(participants.id, input.participantId),
            eq(participants.organisationId, input.organisationId),
          ),
        );
    }

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action,
      resourceType: "participant",
      resourceId: input.participantId,
      metadata: { mode: input.mode },
    });
    await tx.insert(deletionAuditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action,
      resourceType: "participant",
      resourceId: input.participantId,
      metadata: { mode: input.mode },
    });
  });

  await bumpAnalyticsVersion(input.organisationId);
  return { mode: input.mode, participantId: input.participantId };
}
