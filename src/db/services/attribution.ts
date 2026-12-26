import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  attributionRecords,
  campaigns,
  canonicalEvents,
  registrations,
} from "@/db/schema";
import {
  attributeConversions,
  type Touchpoint,
} from "@/lib/attribution";
import type { AttributionModel } from "@/lib/campaigns";

export class AttributionValidationError extends Error {}

export const DEFAULT_CONVERSION_EVENTS = [
  "developer_account_created",
  "first_api_call_succeeded",
  "project_submitted",
];

export type AttributionCalculationSummary = {
  model: AttributionModel;
  conversionWindowDays: number;
  totalConversions: number;
  attributed: number;
  unattributed: number;
};

async function assertCampaignInOrganisation(
  organisationId: string,
  campaignId: string,
): Promise<void> {
  const db = getDb();
  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(
      and(
        eq(campaigns.id, campaignId),
        eq(campaigns.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (!campaign) {
    throw new AttributionValidationError(
      "Campaign not found in this organisation.",
    );
  }
}

/**
 * Recomputes attribution records for one organisation and model from
 * stored touchpoints and canonical conversion events. Results are
 * reproducible and upserted on (organisation, participant, conversion,
 * model), so rerunning never duplicates a conversion.
 */
export async function calculateAttributions(input: {
  organisationId: string;
  campaignId?: string;
  model: AttributionModel;
  conversionWindowDays?: number;
  conversionEventNames?: string[];
}): Promise<AttributionCalculationSummary> {
  const db = getDb();
  const windowDays = input.conversionWindowDays ?? 30;
  const conversionEventNames =
    input.conversionEventNames ?? DEFAULT_CONVERSION_EVENTS;
  if (input.campaignId) {
    await assertCampaignInOrganisation(
      input.organisationId,
      input.campaignId,
    );
  }

  const [
    registrationTouches,
    publicRegistrationTouches,
    visitTouches,
    conversionRows,
  ] = await Promise.all([
    db
      .select({
        participantId: registrations.participantId,
        campaignId: registrations.campaignId,
        campaignSourceId: registrations.campaignSourceId,
        occurredAt: registrations.registeredAt,
      })
      .from(registrations)
      .where(
        and(
          eq(registrations.organisationId, input.organisationId),
          sql`${registrations.campaignId} is not null`,
        ),
      ),
    db
      .select({
        participantId: canonicalEvents.participantId,
        campaignId: canonicalEvents.campaignId,
        campaignSourceId: canonicalEvents.campaignSourceId,
        occurredAt: canonicalEvents.occurredAt,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          eq(canonicalEvents.eventName, "registration_completed"),
          sql`${canonicalEvents.participantId} is not null`,
          sql`${canonicalEvents.campaignId} is not null`,
          ne(canonicalEvents.sourceType, "simulated"),
          ne(canonicalEvents.verificationStatus, "simulated"),
        ),
      ),
    db
      .select({
        participantId: canonicalEvents.participantId,
        campaignId: canonicalEvents.campaignId,
        campaignSourceId: canonicalEvents.campaignSourceId,
        occurredAt: canonicalEvents.occurredAt,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          eq(canonicalEvents.eventName, "landing_page_visit"),
          sql`${canonicalEvents.participantId} is not null`,
          sql`${canonicalEvents.campaignId} is not null`,
          ne(canonicalEvents.sourceType, "simulated"),
          ne(canonicalEvents.verificationStatus, "simulated"),
        ),
      ),
    db
      .select({
        id: canonicalEvents.id,
        participantId: canonicalEvents.participantId,
        occurredAt: canonicalEvents.occurredAt,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          inArray(canonicalEvents.eventName, conversionEventNames),
          sql`${canonicalEvents.participantId} is not null`,
          ne(canonicalEvents.sourceType, "simulated"),
          ne(canonicalEvents.verificationStatus, "simulated"),
        ),
      ),
  ]);

  const touchesByParticipant = new Map<string, Touchpoint[]>();
  const addTouch = (participantId: string | null, touch: Touchpoint) => {
    if (!participantId) return;
    const list = touchesByParticipant.get(participantId) ?? [];
    list.push(touch);
    touchesByParticipant.set(participantId, list);
  };
  for (const row of [...registrationTouches, ...publicRegistrationTouches]) {
    addTouch(row.participantId, {
      campaignId: row.campaignId,
      campaignSourceId: row.campaignSourceId,
      occurredAt: row.occurredAt,
    });
  }
  for (const row of visitTouches) {
    addTouch(row.participantId, {
      campaignId: row.campaignId,
      campaignSourceId: row.campaignSourceId,
      occurredAt: row.occurredAt,
    });
  }

  const conversions = conversionRows
    .filter(
      (row): row is typeof row & { participantId: string } =>
        row.participantId !== null,
    )
    .map((row) => ({
      participantId: row.participantId,
      conversionEventId: row.id,
      occurredAt: row.occurredAt,
    }));

  const results = attributeConversions({
    touchesByParticipant,
    conversions,
    model: input.model,
    conversionWindowDays: windowDays,
  });

  const calculatedAt = new Date();
  for (const result of results) {
    await db
      .insert(attributionRecords)
      .values({
        organisationId: input.organisationId,
        participantId: result.participantId,
        campaignId: result.campaignId,
        campaignSourceId: result.campaignSourceId,
        conversionEventId: result.conversionEventId,
        model: input.model,
        conversionWindowDays: windowDays,
        calculatedAt,
      })
      .onConflictDoUpdate({
        target: [
          attributionRecords.organisationId,
          attributionRecords.participantId,
          attributionRecords.conversionEventId,
          attributionRecords.model,
        ],
        set: {
          campaignId: result.campaignId,
          campaignSourceId: result.campaignSourceId,
          conversionWindowDays: windowDays,
          calculatedAt,
        },
      });
  }

  const scopedResults = input.campaignId
    ? results.filter((result) => result.campaignId === input.campaignId)
    : results;
  const attributed = scopedResults.filter((result) => result.attributed).length;
  return {
    model: input.model,
    conversionWindowDays: windowDays,
    totalConversions: scopedResults.length,
    attributed,
    unattributed: scopedResults.length - attributed,
  };
}

export type AttributionSummary = {
  model: AttributionModel;
  attributed: number;
  unattributed: number;
  byCampaign: Array<{
    campaignId: string | null;
    total: number;
  }>;
  bySource: Array<{
    campaignSourceId: string | null;
    total: number;
  }>;
};

export async function getAttributionSummary(input: {
  organisationId: string;
  campaignId?: string;
  model: AttributionModel;
}): Promise<AttributionSummary> {
  const db = getDb();
  if (input.campaignId) {
    await assertCampaignInOrganisation(
      input.organisationId,
      input.campaignId,
    );
  }
  const rows = await db
    .select({
      campaignId: attributionRecords.campaignId,
      campaignSourceId: attributionRecords.campaignSourceId,
      total: sql<number>`count(*)::int`,
    })
    .from(attributionRecords)
    .innerJoin(
      canonicalEvents,
      eq(attributionRecords.conversionEventId, canonicalEvents.id),
    )
    .where(
      and(
        eq(attributionRecords.organisationId, input.organisationId),
        eq(attributionRecords.model, input.model),
        ne(canonicalEvents.sourceType, "simulated"),
        ne(canonicalEvents.verificationStatus, "simulated"),
        ...(input.campaignId
          ? [eq(attributionRecords.campaignId, input.campaignId)]
          : []),
      ),
    )
    .groupBy(attributionRecords.campaignId, attributionRecords.campaignSourceId);

  const byCampaign = new Map<string | null, number>();
  const bySource = new Map<string | null, number>();
  let attributed = 0;
  let unattributed = 0;
  for (const row of rows) {
    if (row.campaignId === null) {
      unattributed += row.total;
    } else {
      attributed += row.total;
    }
    byCampaign.set(
      row.campaignId,
      (byCampaign.get(row.campaignId) ?? 0) + row.total,
    );
    bySource.set(
      row.campaignSourceId,
      (bySource.get(row.campaignSourceId) ?? 0) + row.total,
    );
  }
  return {
    model: input.model,
    attributed,
    unattributed,
    byCampaign: Array.from(byCampaign.entries()).map(
      ([campaignId, total]) => ({ campaignId, total }),
    ),
    bySource: Array.from(bySource.entries()).map(
      ([campaignSourceId, total]) => ({ campaignSourceId, total }),
    ),
  };
}
