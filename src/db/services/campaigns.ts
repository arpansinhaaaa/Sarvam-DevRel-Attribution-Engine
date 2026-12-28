import { and, asc, count, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  activationDefinitions,
  auditLogs,
  campaignSources,
  campaigns,
  canonicalEvents,
  eventAttendance,
  projectSubmissions,
  registrations,
} from "@/db/schema";
import {
  buildRegistrationDestination,
  CAMPAIGN_STATUSES,
  isSafeRedirectPath,
  type CampaignStatus,
} from "@/lib/campaigns";
import {
  bumpAnalyticsVersion,
  DEFAULT_ANALYTICS_CACHE_TTL_MS,
} from "@/lib/analytics-cache";
import { campaignSummaryKey } from "@/lib/cache-keys";
import { cachedValue } from "@/lib/shared-cache";
import { isVerifiedApiActivation } from "@/lib/events";
import {
  buildPaginationMeta,
  parsePagination,
  type PaginatedResult,
} from "@/lib/pagination";
import { randomSlugSuffix, slugify } from "@/lib/slugs";

export class CampaignNotFoundError extends Error {}
export class CampaignValidationError extends Error {}

function assertCampaignType(value: string): string {
  const normalized = value.trim().toLowerCase().replace(/\s+/g, "_");
  if (!normalized || normalized.length > 60 || !/^[a-z0-9_]+$/.test(normalized)) {
    throw new CampaignValidationError("A valid campaign type is required.");
  }
  return normalized;
}

export async function createCampaign(input: {
  organisationId: string;
  actorUserId: string;
  name: string;
  campaignType: string;
  description?: string | null;
  objective?: string | null;
  startsAt?: Date | null;
  endsAt?: Date | null;
  targetGeography?: string | null;
  budgetAmount?: string | null;
  budgetCurrency?: string | null;
  conversionWindowDays?: number;
  activationDefinitionId?: string | null;
  status?: CampaignStatus;
}): Promise<{ id: string }> {
  const db = getDb();
  const campaignType = assertCampaignType(input.campaignType);
  if (input.startsAt && input.endsAt && input.endsAt < input.startsAt) {
    throw new CampaignValidationError(
      "Campaign end date must be after the start date.",
    );
  }
  if (input.activationDefinitionId) {
    const [definition] = await db
      .select({ id: activationDefinitions.id })
      .from(activationDefinitions)
      .where(
        and(
          eq(activationDefinitions.id, input.activationDefinitionId),
          eq(activationDefinitions.organisationId, input.organisationId),
        ),
      )
      .limit(1);
    if (!definition) {
      throw new CampaignValidationError(
        "Activation definition not found in this organisation.",
      );
    }
  }

  return db.transaction(async (tx) => {
    const [campaign] = await tx
      .insert(campaigns)
      .values({
        organisationId: input.organisationId,
        name: input.name.trim(),
        campaignType,
        description: input.description?.trim() || null,
        objective: input.objective?.trim() || null,
        ownerId: input.actorUserId,
        startsAt: input.startsAt ?? null,
        endsAt: input.endsAt ?? null,
        targetGeography: input.targetGeography?.trim() || null,
        budgetAmount: input.budgetAmount ?? null,
        budgetCurrency: input.budgetCurrency ?? "INR",
        status: input.status ?? "draft",
        activationDefinitionId: input.activationDefinitionId ?? null,
        conversionWindowDays: input.conversionWindowDays ?? 30,
      })
      .returning({ id: campaigns.id });

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "campaign.created",
      resourceType: "campaign",
      resourceId: campaign.id,
      metadata: { name: input.name.trim(), campaignType },
    });

    await bumpAnalyticsVersion(input.organisationId);
    return { id: campaign.id };
  });
}

export type CampaignListRow = {
  id: string;
  name: string;
  campaignType: string;
  status: CampaignStatus;
  startsAt: Date | null;
  endsAt: Date | null;
  budgetAmount: string | null;
  budgetCurrency: string;
  conversionWindowDays: number;
  sources: number;
  registrations: number;
  attendance: number;
  verifiedApiActivations: number;
  projectSubmissions: number;
  verifiedProjects: number;
};

export async function listCampaigns(input: {
  organisationId: string;
  status?: CampaignStatus | null;
  campaignType?: string | null;
  search?: string | null;
}): Promise<CampaignListRow[]> {
  const db = getDb();
  const conditions = [eq(campaigns.organisationId, input.organisationId)];
  if (input.status) conditions.push(eq(campaigns.status, input.status));
  if (input.campaignType) {
    conditions.push(eq(campaigns.campaignType, input.campaignType));
  }
  if (input.search && input.search.trim().length > 0) {
    conditions.push(
      sql`${campaigns.name} ilike ${`%${input.search.trim()}%`}`,
    );
  }

  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      campaignType: campaigns.campaignType,
      status: campaigns.status,
      startsAt: campaigns.startsAt,
      endsAt: campaigns.endsAt,
      budgetAmount: campaigns.budgetAmount,
      budgetCurrency: campaigns.budgetCurrency,
      conversionWindowDays: campaigns.conversionWindowDays,
      sources: sql<number>`(
        select count(*)::int from campaign_sources cs
        where cs.campaign_id = "campaigns"."id"
      )`,
      registrations: sql<number>`(
        select count(*)::int from registrations r
        where r.campaign_id = "campaigns"."id"
      )`,
      attendance: sql<number>`(
        select count(*)::int from event_attendance ea
        join registrations r
          on r.event_id = ea.event_id
         and r.participant_id = ea.participant_id
        where r.campaign_id = "campaigns"."id"
      )`,
      verifiedApiActivations: sql<number>`(
        select count(distinct ce.participant_id)::int from canonical_events ce
        where ce.campaign_id = "campaigns"."id"
          and ce.event_name = 'first_api_call_succeeded'
          and ce.verification_status in ('integration_verified', 'admin_verified')
          and ce.source_type in ('integration', 'admin')
      )`,
      projectSubmissions: sql<number>`(
        select count(*)::int from project_submissions ps
        where ps.campaign_id = "campaigns"."id"
      )`,
      verifiedProjects: sql<number>`(
        select count(*)::int from project_submissions ps
        where ps.campaign_id = "campaigns"."id" and ps.status = 'approved'
      )`,
    })
    .from(campaigns)
    .where(and(...conditions))
    .orderBy(desc(campaigns.createdAt));
}

export async function listCampaignsPage(input: {
  organisationId: string;
  status?: CampaignStatus | null;
  campaignType?: string | null;
  search?: string | null;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<CampaignListRow>> {
  const db = getDb();
  const { page, pageSize, offset } = parsePagination({
    page: input.page,
    pageSize: input.pageSize,
  });
  const conditions = [eq(campaigns.organisationId, input.organisationId)];
  if (input.status) conditions.push(eq(campaigns.status, input.status));
  if (input.campaignType) {
    conditions.push(eq(campaigns.campaignType, input.campaignType));
  }
  if (input.search && input.search.trim().length > 0) {
    conditions.push(
      sql`${campaigns.name} ilike ${`%${input.search.trim()}%`}`,
    );
  }
  const where = and(...conditions);
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: campaigns.id,
        name: campaigns.name,
        campaignType: campaigns.campaignType,
        status: campaigns.status,
        startsAt: campaigns.startsAt,
        endsAt: campaigns.endsAt,
        budgetAmount: campaigns.budgetAmount,
        budgetCurrency: campaigns.budgetCurrency,
        conversionWindowDays: campaigns.conversionWindowDays,
        sources: sql<number>`(
          select count(*)::int from campaign_sources cs
          where cs.campaign_id = "campaigns"."id"
        )`,
        registrations: sql<number>`(
          select count(*)::int from registrations r
          where r.campaign_id = "campaigns"."id"
        )`,
        attendance: sql<number>`(
          select count(*)::int from event_attendance ea
          join registrations r
            on r.event_id = ea.event_id
           and r.participant_id = ea.participant_id
          where r.campaign_id = "campaigns"."id"
        )`,
        verifiedApiActivations: sql<number>`(
          select count(distinct ce.participant_id)::int from canonical_events ce
          where ce.campaign_id = "campaigns"."id"
            and ce.event_name = 'first_api_call_succeeded'
            and ce.verification_status in ('integration_verified', 'admin_verified')
            and ce.source_type in ('integration', 'admin')
        )`,
        projectSubmissions: sql<number>`(
          select count(*)::int from project_submissions ps
          where ps.campaign_id = "campaigns"."id"
        )`,
        verifiedProjects: sql<number>`(
          select count(*)::int from project_submissions ps
          where ps.campaign_id = "campaigns"."id" and ps.status = 'approved'
        )`,
      })
      .from(campaigns)
      .where(where)
      .orderBy(desc(campaigns.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ total: count() }).from(campaigns).where(where),
  ]);
  const total = Number(totalRows[0]?.total ?? 0);
  return { rows, ...buildPaginationMeta({ total, page, pageSize }) };
}

export async function getCampaignSummary(organisationId: string): Promise<{
  total: number;
  active: number;
  registrations: number;
  attendance: number;
  verifiedActivations: number;
  verifiedProjects: number;
}> {
  return cachedValue(
    campaignSummaryKey(organisationId),
    async () => {
      const db = getDb();
      const [row] = await db
        .select({
          total: sql<number>`count(*)::int`,
          active: sql<number>`count(*) filter (where ${campaigns.status} = 'active')::int`,
          registrations: sql<number>`(
            select count(*)::int from registrations r
            join campaigns c on c.id = r.campaign_id
            where c.organisation_id = ${organisationId}
          )`,
          attendance: sql<number>`(
            select count(*)::int from event_attendance ea
            join registrations r
              on r.event_id = ea.event_id
             and r.participant_id = ea.participant_id
            join campaigns c on c.id = r.campaign_id
            where c.organisation_id = ${organisationId}
          )`,
          verifiedActivations: sql<number>`(
            select count(distinct ce.participant_id)::int from canonical_events ce
            join campaigns c on c.id = ce.campaign_id
            where c.organisation_id = ${organisationId}
              and ce.event_name = 'first_api_call_succeeded'
              and ce.verification_status in ('integration_verified', 'admin_verified')
              and ce.source_type in ('integration', 'admin')
          )`,
          verifiedProjects: sql<number>`(
            select count(*)::int from project_submissions ps
            join campaigns c on c.id = ps.campaign_id
            where c.organisation_id = ${organisationId} and ps.status = 'approved'
          )`,
        })
        .from(campaigns)
        .where(eq(campaigns.organisationId, organisationId));
      return {
        total: Number(row?.total ?? 0),
        active: Number(row?.active ?? 0),
        registrations: Number(row?.registrations ?? 0),
        attendance: Number(row?.attendance ?? 0),
        verifiedActivations: Number(row?.verifiedActivations ?? 0),
        verifiedProjects: Number(row?.verifiedProjects ?? 0),
      };
    },
    DEFAULT_ANALYTICS_CACHE_TTL_MS,
  );
}

export async function listSourceOptions(
  organisationId: string,
): Promise<Array<{ id: string; campaignId: string; label: string }>> {
  const db = getDb();
  return db
    .select({
      id: campaignSources.id,
      campaignId: campaignSources.campaignId,
      label: campaignSources.label,
    })
    .from(campaignSources)
    .where(eq(campaignSources.organisationId, organisationId))
    .orderBy(asc(campaignSources.label));
}

export type CampaignSourceRow = {
  id: string;
  label: string;
  channel: string | null;
  sourceSlug: string;
  destinationPath: string | null;
  isActive: boolean;
  createdAt: Date;
  visits: number;
  registrations: number;
  uniqueRegistrations: number;
  attendance: number;
  verifiedApiActivations: number;
};

export async function listCampaignSources(input: {
  organisationId: string;
  campaignId: string;
}): Promise<CampaignSourceRow[]> {
  const db = getDb();
  return db
    .select({
      id: campaignSources.id,
      label: campaignSources.label,
      channel: campaignSources.channel,
      sourceSlug: campaignSources.sourceSlug,
      destinationPath: campaignSources.destinationPath,
      isActive: campaignSources.isActive,
      createdAt: campaignSources.createdAt,
      visits: sql<number>`(
        select count(*)::int from canonical_events ce
        where ce.campaign_source_id = "campaign_sources"."id"
          and ce.event_name = 'landing_page_visit'
      )`,
      registrations: sql<number>`(
        select count(*)::int from registrations r
        where r.campaign_source_id = "campaign_sources"."id"
      )`,
      uniqueRegistrations: sql<number>`(
        select count(distinct r.participant_id)::int from registrations r
        where r.campaign_source_id = "campaign_sources"."id"
      )`,
      attendance: sql<number>`(
        select count(*)::int from event_attendance ea
        join registrations r
          on r.event_id = ea.event_id
         and r.participant_id = ea.participant_id
        where r.campaign_source_id = "campaign_sources"."id"
      )`,
      verifiedApiActivations: sql<number>`(
        select count(distinct ce.participant_id)::int from canonical_events ce
        where ce.campaign_source_id = "campaign_sources"."id"
          and ce.event_name = 'first_api_call_succeeded'
          and ce.verification_status in ('integration_verified', 'admin_verified')
          and ce.source_type in ('integration', 'admin')
      )`,
    })
    .from(campaignSources)
    .where(
      and(
        eq(campaignSources.organisationId, input.organisationId),
        eq(campaignSources.campaignId, input.campaignId),
      ),
    )
    .orderBy(asc(campaignSources.createdAt));
}

export type CampaignDetail = {
  id: string;
  organisationId: string;
  name: string;
  campaignType: string;
  description: string | null;
  objective: string | null;
  status: CampaignStatus;
  startsAt: Date | null;
  endsAt: Date | null;
  targetGeography: string | null;
  budgetAmount: string | null;
  budgetCurrency: string;
  conversionWindowDays: number;
  activationDefinitionId: string | null;
  activationDefinitionName: string | null;
  createdAt: Date;
  updatedAt: Date;
  counts: {
    visits: number;
    registrations: number;
    uniqueRegistrations: number;
    attendance: number;
    attendanceConversion: number | null;
    verifiedApiActivations: number;
    projectSubmissions: number;
    verifiedProjects: number;
    repeatParticipants: number;
  };
  sources: CampaignSourceRow[];
};

export async function getCampaignDetail(input: {
  organisationId: string;
  campaignId: string;
}): Promise<CampaignDetail> {
  const db = getDb();
  const [campaign] = await db
    .select({
      id: campaigns.id,
      organisationId: campaigns.organisationId,
      name: campaigns.name,
      campaignType: campaigns.campaignType,
      description: campaigns.description,
      objective: campaigns.objective,
      status: campaigns.status,
      startsAt: campaigns.startsAt,
      endsAt: campaigns.endsAt,
      targetGeography: campaigns.targetGeography,
      budgetAmount: campaigns.budgetAmount,
      budgetCurrency: campaigns.budgetCurrency,
      conversionWindowDays: campaigns.conversionWindowDays,
      activationDefinitionId: campaigns.activationDefinitionId,
      activationDefinitionName: activationDefinitions.name,
      createdAt: campaigns.createdAt,
      updatedAt: campaigns.updatedAt,
    })
    .from(campaigns)
    .leftJoin(
      activationDefinitions,
      eq(campaigns.activationDefinitionId, activationDefinitions.id),
    )
    .where(
      and(
        eq(campaigns.id, input.campaignId),
        eq(campaigns.organisationId, input.organisationId),
      ),
    )
    .limit(1);

  if (!campaign) {
    throw new CampaignNotFoundError("Campaign not found in this organisation.");
  }

  const [
    sources,
    visitRows,
    registrationRows,
    publicRegistrationRows,
    attendanceRows,
    activationRows,
    projectRows,
  ] = await Promise.all([
    listCampaignSources({
      organisationId: input.organisationId,
      campaignId: campaign.id,
    }),
    db
      .select({ campaignSourceId: canonicalEvents.campaignSourceId })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          eq(canonicalEvents.campaignId, campaign.id),
          eq(canonicalEvents.eventName, "landing_page_visit"),
        ),
      ),
    db
      .select({
        participantId: registrations.participantId,
        campaignSourceId: registrations.campaignSourceId,
      })
      .from(registrations)
      .where(
        and(
          eq(registrations.organisationId, input.organisationId),
          eq(registrations.campaignId, campaign.id),
        ),
      ),
    db
      .select({
        participantId: canonicalEvents.participantId,
        campaignSourceId: canonicalEvents.campaignSourceId,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          eq(canonicalEvents.campaignId, campaign.id),
          eq(canonicalEvents.eventName, "registration_completed"),
          isNotNull(canonicalEvents.participantId),
          ne(canonicalEvents.sourceType, "simulated"),
          ne(canonicalEvents.verificationStatus, "simulated"),
        ),
      ),
    db
      .select({
        eventId: eventAttendance.eventId,
        participantId: eventAttendance.participantId,
        campaignSourceId: registrations.campaignSourceId,
      })
      .from(eventAttendance)
      .innerJoin(
        registrations,
        and(
          eq(eventAttendance.eventId, registrations.eventId),
          eq(eventAttendance.participantId, registrations.participantId),
        ),
      )
      .where(
        and(
          eq(registrations.organisationId, input.organisationId),
          eq(registrations.campaignId, campaign.id),
        ),
      ),
    db
      .select({
        participantId: canonicalEvents.participantId,
        eventName: canonicalEvents.eventName,
        sourceType: canonicalEvents.sourceType,
        verificationStatus: canonicalEvents.verificationStatus,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          eq(canonicalEvents.campaignId, campaign.id),
          eq(canonicalEvents.eventName, "first_api_call_succeeded"),
        ),
      ),
    db
      .select({ status: projectSubmissions.status })
      .from(projectSubmissions)
      .where(
        and(
          eq(projectSubmissions.organisationId, input.organisationId),
          eq(projectSubmissions.campaignId, campaign.id),
        ),
      ),
  ]);

  const verifiedActivationParticipants = new Set<string>();
  for (const row of activationRows) {
    if (
      row.participantId &&
      isVerifiedApiActivation({
        eventName: row.eventName,
        sourceType: row.sourceType,
        verificationStatus: row.verificationStatus,
      })
    ) {
      verifiedActivationParticipants.add(row.participantId);
    }
  }

  const attendanceEventsByParticipant = new Map<string, Set<string>>();
  for (const row of attendanceRows) {
    const set = attendanceEventsByParticipant.get(row.participantId) ?? new Set();
    set.add(row.eventId);
    attendanceEventsByParticipant.set(row.participantId, set);
  }
  const repeatParticipants = Array.from(
    attendanceEventsByParticipant.values(),
  ).filter((set) => set.size > 1).length;

  const registrationParticipantIds = new Set(
    registrationRows.map((row) => row.participantId),
  );
  const extraPublicRegistrations = publicRegistrationRows.filter(
    (row) =>
      row.participantId && !registrationParticipantIds.has(row.participantId),
  );
  const registrationsCount =
    registrationRows.length + extraPublicRegistrations.length;
  const uniqueRegistrations = new Set([
    ...registrationRows.map((row) => row.participantId),
    ...extraPublicRegistrations.map((row) => row.participantId as string),
  ]).size;
  const attendanceConversion =
    uniqueRegistrations > 0
      ? attendanceRows.length / uniqueRegistrations
      : null;

  return {
    ...campaign,
    counts: {
      visits: visitRows.length,
      registrations: registrationsCount,
      uniqueRegistrations,
      attendance: attendanceRows.length,
      attendanceConversion,
      verifiedApiActivations: verifiedActivationParticipants.size,
      projectSubmissions: projectRows.length,
      verifiedProjects: projectRows.filter((row) => row.status === "approved")
        .length,
      repeatParticipants,
    },
    sources,
  };
}

export async function updateCampaign(input: {
  organisationId: string;
  campaignId: string;
  actorUserId: string;
  name?: string;
  campaignType?: string;
  description?: string | null;
  objective?: string | null;
  status?: CampaignStatus;
  startsAt?: Date | null;
  endsAt?: Date | null;
  targetGeography?: string | null;
  budgetAmount?: string | null;
  budgetCurrency?: string | null;
  conversionWindowDays?: number;
  activationDefinitionId?: string | null;
}): Promise<void> {
  const db = getDb();
  const [existing] = await db
    .select({
      id: campaigns.id,
      startsAt: campaigns.startsAt,
      endsAt: campaigns.endsAt,
    })
    .from(campaigns)
    .where(
      and(
        eq(campaigns.id, input.campaignId),
        eq(campaigns.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!existing) {
    throw new CampaignNotFoundError("Campaign not found in this organisation.");
  }
  if (input.status && !CAMPAIGN_STATUSES.includes(input.status)) {
    throw new CampaignValidationError("Invalid campaign status.");
  }
  if (input.activationDefinitionId) {
    const [definition] = await db
      .select({ id: activationDefinitions.id })
      .from(activationDefinitions)
      .where(
        and(
          eq(activationDefinitions.id, input.activationDefinitionId),
          eq(activationDefinitions.organisationId, input.organisationId),
        ),
      )
      .limit(1);
    if (!definition) {
      throw new CampaignValidationError(
        "Activation definition not found in this organisation.",
      );
    }
  }
  const nextStartsAt =
    input.startsAt !== undefined ? input.startsAt : existing.startsAt;
  const nextEndsAt = input.endsAt !== undefined ? input.endsAt : existing.endsAt;
  if (nextStartsAt && nextEndsAt && nextEndsAt < nextStartsAt) {
    throw new CampaignValidationError(
      "Campaign end date must be after the start date.",
    );
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  const changed: string[] = [];
  if (input.name !== undefined) {
    updates.name = input.name.trim();
    changed.push("name");
  }
  if (input.campaignType !== undefined) {
    updates.campaignType = assertCampaignType(input.campaignType);
    changed.push("campaignType");
  }
  if (input.description !== undefined) {
    updates.description = input.description?.trim() || null;
    changed.push("description");
  }
  if (input.objective !== undefined) {
    updates.objective = input.objective?.trim() || null;
    changed.push("objective");
  }
  if (input.status !== undefined) {
    updates.status = input.status;
    changed.push("status");
  }
  if (input.startsAt !== undefined) {
    updates.startsAt = input.startsAt;
    changed.push("startsAt");
  }
  if (input.endsAt !== undefined) {
    updates.endsAt = input.endsAt;
    changed.push("endsAt");
  }
  if (input.targetGeography !== undefined) {
    updates.targetGeography = input.targetGeography?.trim() || null;
    changed.push("targetGeography");
  }
  if (input.budgetAmount !== undefined) {
    updates.budgetAmount = input.budgetAmount;
    changed.push("budgetAmount");
  }
  if (input.budgetCurrency !== undefined) {
    updates.budgetCurrency = input.budgetCurrency ?? "INR";
    changed.push("budgetCurrency");
  }
  if (input.conversionWindowDays !== undefined) {
    updates.conversionWindowDays = input.conversionWindowDays;
    changed.push("conversionWindowDays");
  }
  if (input.activationDefinitionId !== undefined) {
    updates.activationDefinitionId = input.activationDefinitionId;
    changed.push("activationDefinitionId");
  }

  await db.transaction(async (tx) => {
    await tx
      .update(campaigns)
      .set(updates)
      .where(
        and(
          eq(campaigns.id, input.campaignId),
          eq(campaigns.organisationId, input.organisationId),
        ),
      );
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "campaign.updated",
      resourceType: "campaign",
      resourceId: input.campaignId,
      metadata: { changed },
    });
  });
  await bumpAnalyticsVersion(input.organisationId);
}

export async function createCampaignSource(input: {
  organisationId: string;
  campaignId: string;
  actorUserId: string;
  label: string;
  channel?: string | null;
  destinationPath?: string | null;
}): Promise<{ id: string; sourceSlug: string }> {
  const db = getDb();
  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(
      and(
        eq(campaigns.id, input.campaignId),
        eq(campaigns.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!campaign) {
    throw new CampaignNotFoundError("Campaign not found in this organisation.");
  }

  const base = slugify(input.label) || "source";
  let sourceSlug = `${base}-${randomSlugSuffix(6)}`;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [existing] = await db
      .select({ id: campaignSources.id })
      .from(campaignSources)
      .where(eq(campaignSources.sourceSlug, sourceSlug))
      .limit(1);
    if (!existing) break;
    sourceSlug = `${base}-${randomSlugSuffix(6)}`;
  }

  let destinationPath = input.destinationPath?.trim() || null;
  if (destinationPath) {
    if (!isSafeRedirectPath(destinationPath)) {
      throw new CampaignValidationError(
        "Destination must be a relative path on this site, for example /register.",
      );
    }
  } else {
    destinationPath = buildRegistrationDestination({
      campaignId: input.campaignId,
      sourceSlug,
    });
  }

  return db.transaction(async (tx) => {
    const [source] = await tx
      .insert(campaignSources)
      .values({
        organisationId: input.organisationId,
        campaignId: input.campaignId,
        label: input.label.trim(),
        channel: input.channel?.trim() || null,
        sourceSlug,
        destinationPath,
        isActive: true,
      })
      .returning({ id: campaignSources.id });

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "campaign.source_created",
      resourceType: "campaign_source",
      resourceId: source.id,
      metadata: { campaignId: input.campaignId, label: input.label.trim() },
    });

    await bumpAnalyticsVersion(input.organisationId);
    return { id: source.id, sourceSlug };
  });
}

export type TrackingSource = {
  id: string;
  organisationId: string;
  campaignId: string;
  campaignName: string;
  campaignStatus: CampaignStatus;
  label: string;
  channel: string | null;
  sourceSlug: string;
  destinationPath: string | null;
  isActive: boolean;
};

export async function getCampaignSourceBySlug(
  slug: string,
): Promise<TrackingSource | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: campaignSources.id,
      organisationId: campaignSources.organisationId,
      campaignId: campaignSources.campaignId,
      campaignName: campaigns.name,
      campaignStatus: campaigns.status,
      label: campaignSources.label,
      channel: campaignSources.channel,
      sourceSlug: campaignSources.sourceSlug,
      destinationPath: campaignSources.destinationPath,
      isActive: campaignSources.isActive,
    })
    .from(campaignSources)
    .innerJoin(campaigns, eq(campaignSources.campaignId, campaigns.id))
    .where(eq(campaignSources.sourceSlug, slug))
    .limit(1);
  return row ?? null;
}
