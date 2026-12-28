import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  consents,
  identityLinks,
  participants,
  referralRelationships,
  visitors,
} from "@/db/schema";
import { getCampaignSourceBySlug } from "@/db/services/campaigns";
import { resolveReferralCode } from "@/db/services/referrals";
import { ingestCanonicalEvent } from "@/db/services/telemetry";
import { bumpAnalyticsVersion } from "@/lib/analytics-cache";
import {
  DEVELOPER_REGISTRATION_CONSENT_TYPE,
  DEVELOPER_REGISTRATION_POLICY_VERSION,
} from "@/lib/consent";
import { logger } from "@/lib/logger";
import { generateEventId } from "@/lib/telemetry";

export class PublicRegistrationError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "PublicRegistrationError";
    this.status = status;
  }
}

export type PublicRegistrationInput = {
  campaignId: string;
  sourceSlug: string;
  name: string;
  email: string;
  consentAccepted: boolean;
  visitorAnonymousId?: string | null;
  /** Optional referral code from a ?ref= link. Resolved within the organisation. */
  referralCode?: string | null;
};

/**
 * Public developer registration from a campaign tracking link. Records the
 * participant, explicit consent, an optional consent-based visitor link and
 * a canonical registration_completed event. A registration is never counted
 * as a verified API activation.
 */
export async function registerDeveloper(
  input: PublicRegistrationInput,
): Promise<{ participantId: string; created: boolean }> {
  if (input.consentAccepted !== true) {
    throw new PublicRegistrationError(
      "Please accept the privacy notice to register.",
      400,
    );
  }

  const source = await getCampaignSourceBySlug(input.sourceSlug);
  if (!source || source.campaignId !== input.campaignId) {
    throw new PublicRegistrationError(
      "This registration link is not valid.",
      404,
    );
  }
  if (!source.isActive || source.campaignStatus === "archived") {
    throw new PublicRegistrationError(
      "This campaign is no longer accepting registrations.",
      410,
    );
  }

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const db = getDb();
  const referralCode = input.referralCode?.trim() || null;
  const referral = referralCode
    ? await resolveReferralCode({
        organisationId: source.organisationId,
        code: referralCode,
      })
    : null;

  const result = await db.transaction(async (tx) => {
    // Serialise concurrent registrations for the same organisation and email
    // without requiring a unique-index migration. The transaction-scoped lock
    // is released on commit or rollback.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${source.organisationId}), hashtext(${email}))`,
    );

    const [existing] = await tx
      .select({ id: participants.id })
      .from(participants)
      .where(
        and(
          eq(participants.organisationId, source.organisationId),
          sql`lower(${participants.emailProtected}) = ${email}`,
        ),
      )
      .limit(1);

    let participantId = existing?.id;
    let created = false;
    if (!participantId) {
      const [participant] = await tx
        .insert(participants)
        .values({
          organisationId: source.organisationId,
          displayName: name,
          emailProtected: email,
        })
        .returning({ id: participants.id });
      participantId = participant.id;
      created = true;
    }

    const [consent] = await tx
      .insert(consents)
      .values({
        organisationId: source.organisationId,
        participantId,
        consentType: DEVELOPER_REGISTRATION_CONSENT_TYPE,
        status: "granted",
        policyVersion: DEVELOPER_REGISTRATION_POLICY_VERSION,
        source: "public_registration",
      })
      .returning({ id: consents.id });

    if (input.visitorAnonymousId) {
      await tx
        .insert(visitors)
        .values({
          organisationId: source.organisationId,
          anonymousId: input.visitorAnonymousId,
        })
        .onConflictDoUpdate({
          target: [visitors.organisationId, visitors.anonymousId],
          set: { lastSeenAt: new Date() },
        });
      await tx
        .insert(identityLinks)
        .values({
          organisationId: source.organisationId,
          participantId,
          provider: "visitor",
          externalSubjectId: input.visitorAnonymousId,
          consentId: consent.id,
        })
        .onConflictDoNothing({
          target: [
            identityLinks.organisationId,
            identityLinks.participantId,
            identityLinks.provider,
            identityLinks.externalSubjectId,
          ],
        });
    }

    if (
      referral &&
      !("referrerParticipantId" in referral && referral.referrerParticipantId === participantId)
    ) {
      const [existingReferral] = await tx
        .select({ id: referralRelationships.id })
        .from(referralRelationships)
        .where(
          and(
            eq(referralRelationships.organisationId, source.organisationId),
            eq(referralRelationships.referredParticipantId, participantId),
          ),
        )
        .limit(1);
      if (!existingReferral) {
        await tx.insert(referralRelationships).values({
          organisationId: source.organisationId,
          referredParticipantId: participantId,
          referrerAmbassadorId:
            "referrerAmbassadorId" in referral
              ? referral.referrerAmbassadorId
              : null,
          referrerParticipantId:
            "referrerParticipantId" in referral
              ? referral.referrerParticipantId
              : null,
          method: "referral_code",
          referralCode,
        });
      }
    }

    await tx.insert(auditLogs).values({
      organisationId: source.organisationId,
      action: "registration.public_completed",
      resourceType: "participant",
      resourceId: participantId,
      metadata: {
        campaignId: source.campaignId,
        sourceSlug: source.sourceSlug,
        created,
        referral: Boolean(referral),
      },
    });

    return { participantId, created };
  });

  await bumpAnalyticsVersion(source.organisationId);

  try {
    await ingestCanonicalEvent({
      organisationId: source.organisationId,
      sourceType: "native",
      verificationStatus: "observed",
      event: {
        eventId: generateEventId("reg"),
        eventName: "registration_completed",
        participantId: result.participantId,
        campaignId: source.campaignId,
        campaignSourceId: source.id,
        occurredAt: new Date().toISOString(),
        environment: "production",
        metadata: {
          source_slug: source.sourceSlug,
          ...(source.channel ? { channel: source.channel } : {}),
          campaign: source.campaignName,
        },
      },
    });
  } catch (error) {
    // The registration and consent are already stored. Log the telemetry
    // failure so it can be replayed without blocking the developer.
    logger.error("Failed to record registration_completed event", { error });
  }

  return result;
}
