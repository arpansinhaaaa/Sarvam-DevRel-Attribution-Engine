import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { getDb } from "@/db";
import {
  ambassadorCohorts,
  ambassadors,
  auditLogs,
  campaignSources,
  campaigns,
  canonicalEvents,
  cities,
  colleges,
  eventAttendance,
  eventOrganisers,
  eventReports,
  events,
  notifications,
  participants,
  projectSubmissions,
  registrations,
  states,
  users,
} from "@/db/schema";
import type {
  EventEvidence,
  EventReviewAgentResult,
} from "@/db/schema/events";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import {
  buildEventReviewDraft,
  canTransitionEventStatus,
  isVerifiedApiActivation,
} from "@/lib/events";
import type { EventStatus } from "@/lib/events";
import {
  buildPaginationMeta,
  parsePagination,
  type PaginatedResult,
} from "@/lib/pagination";
import type { DevRelRole } from "@/lib/rbac";
import { bumpAnalyticsVersion } from "@/lib/analytics-cache";
import { runLiveEventReview } from "@/lib/sarvam/review";

export class EventNotFoundError extends Error {}
export class EventWorkflowError extends Error {}
export class EventValidationError extends Error {}

export type EventFormat = "online" | "offline" | "hybrid";

function assertEventType(eventType: string): string {
  const value = eventType.trim().toLowerCase().replace(/\s+/g, "_");
  if (!value || value.length > 50) {
    throw new EventValidationError("Event type is required.");
  }
  if (!/^[a-z0-9_]+$/.test(value)) {
    throw new EventValidationError(
      "Event type may contain lowercase letters, numbers and underscores.",
    );
  }
  // Defaults are suggested in the UI; custom types remain valid.
  return value;
}

async function assertCampaignInOrganisation(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organisationId: string,
  campaignId: string,
) {
  const [campaign] = await tx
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
    throw new EventValidationError(
      "Campaign not found in this organisation.",
    );
  }
}

async function assertCampaignSourceInOrganisation(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organisationId: string,
  campaignSourceId: string,
  campaignId?: string | null,
) {
  const [source] = await tx
    .select({
      id: campaignSources.id,
      campaignId: campaignSources.campaignId,
    })
    .from(campaignSources)
    .where(
      and(
        eq(campaignSources.id, campaignSourceId),
        eq(campaignSources.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (!source) {
    throw new EventValidationError(
      "Campaign source not found in this organisation.",
    );
  }
  if (campaignId && campaignId !== source.campaignId) {
    throw new EventValidationError(
      "Campaign source does not belong to the supplied campaign.",
    );
  }
}

async function assertCohortInOrganisation(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organisationId: string,
  cohortId: string,
) {
  const [cohort] = await tx
    .select({ id: ambassadorCohorts.id })
    .from(ambassadorCohorts)
    .where(
      and(
        eq(ambassadorCohorts.id, cohortId),
        eq(ambassadorCohorts.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (!cohort) {
    throw new EventValidationError("Cohort not found in this organisation.");
  }
}

async function assertAmbassadorInOrganisation(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organisationId: string,
  ambassadorId: string,
) {
  const [ambassador] = await tx
    .select({ id: ambassadors.id })
    .from(ambassadors)
    .where(
      and(
        eq(ambassadors.id, ambassadorId),
        eq(ambassadors.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (!ambassador) {
    throw new EventValidationError(
      "Ambassador not found in this organisation.",
    );
  }
}

export type CreateEventInput = {
  organisationId: string;
  createdByUserId: string;
  createdByRole: DevRelRole | "ambassador";
  /** Required when an ambassador creates the event. */
  primaryAmbassadorId?: string | null;
  coOrganiserAmbassadorIds?: string[];
  name: string;
  eventType: string;
  description?: string | null;
  objectives?: string | null;
  campaignId?: string | null;
  cohortId?: string | null;
  stateId?: string | null;
  cityId?: string | null;
  collegeId?: string | null;
  venue?: string | null;
  format: EventFormat;
  startsAt?: Date | null;
  endsAt?: Date | null;
  registrationUrl?: string | null;
  capacity?: number | null;
  /** DevRel managers can save a draft instead of approving immediately. */
  asDraft?: boolean;
};

/**
 * Creates an event. Ambassador-created events start as drafts and go
 * through submission and review. DevRel manager-created events skip the
 * submission step and start approved unless saved as a draft.
 */
export async function createEvent(
  input: CreateEventInput,
): Promise<{ id: string; status: EventStatus }> {
  const db = getDb();
  const eventType = assertEventType(input.eventType);
  const isAmbassador = input.createdByRole === "ambassador";
  const initialStatus: EventStatus = isAmbassador
    ? "draft"
    : input.asDraft
      ? "draft"
      : "approved";

  if (isAmbassador && !input.primaryAmbassadorId) {
    throw new EventValidationError(
      "An ambassador organiser is required for ambassador-created events.",
    );
  }
  if (input.startsAt && input.endsAt && input.endsAt < input.startsAt) {
    throw new EventValidationError("Event end time must be after start time.");
  }

  return db.transaction(async (tx) => {
    if (input.campaignId) {
      await assertCampaignInOrganisation(
        tx,
        input.organisationId,
        input.campaignId,
      );
    }
    if (input.cohortId) {
      await assertCohortInOrganisation(
        tx,
        input.organisationId,
        input.cohortId,
      );
    }
    if (input.primaryAmbassadorId) {
      await assertAmbassadorInOrganisation(
        tx,
        input.organisationId,
        input.primaryAmbassadorId,
      );
    }
    for (const coOrganiserId of input.coOrganiserAmbassadorIds ?? []) {
      await assertAmbassadorInOrganisation(
        tx,
        input.organisationId,
        coOrganiserId,
      );
    }

    const [event] = await tx
      .insert(events)
      .values({
        organisationId: input.organisationId,
        name: input.name.trim(),
        eventType,
        description: input.description?.trim() || null,
        objectives: input.objectives?.trim() || null,
        campaignId: input.campaignId ?? null,
        cohortId: input.cohortId ?? null,
        stateId: input.stateId ?? null,
        cityId: input.cityId ?? null,
        collegeId: input.collegeId ?? null,
        venue: input.venue?.trim() || null,
        format: input.format,
        startsAt: input.startsAt ?? null,
        endsAt: input.endsAt ?? null,
        registrationUrl: input.registrationUrl?.trim() || null,
        capacity: input.capacity ?? null,
        status: initialStatus,
        createdByUserId: input.createdByUserId,
      })
      .returning({ id: events.id });

    if (input.primaryAmbassadorId) {
      await tx.insert(eventOrganisers).values({
        organisationId: input.organisationId,
        eventId: event.id,
        ambassadorId: input.primaryAmbassadorId,
        organiserRole: "primary",
      });
    } else {
      await tx.insert(eventOrganisers).values({
        organisationId: input.organisationId,
        eventId: event.id,
        devrelUserId: input.createdByUserId,
        organiserRole: "primary",
      });
    }

    for (const coOrganiserId of input.coOrganiserAmbassadorIds ?? []) {
      if (coOrganiserId === input.primaryAmbassadorId) {
        continue;
      }
      await tx.insert(eventOrganisers).values({
        organisationId: input.organisationId,
        eventId: event.id,
        ambassadorId: coOrganiserId,
        organiserRole: "co_organiser",
      });
    }

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.createdByUserId,
      action: "event.created",
      resourceType: "event",
      resourceId: event.id,
      metadata: {
        eventType,
        status: initialStatus,
        createdByRole: input.createdByRole,
      },
    });

    await bumpAnalyticsVersion(input.organisationId);
    return { id: event.id, status: initialStatus };
  });
}

export type EventListRow = {
  id: string;
  name: string;
  eventType: string;
  status: EventStatus;
  format: EventFormat;
  startsAt: Date | null;
  cityName: string | null;
  stateName: string | null;
  collegeName: string | null;
  campaignName: string | null;
  organiserName: string | null;
  registrations: number;
  attendance: number;
};

export async function listEvents(input: {
  organisationId: string;
  status?: EventStatus | null;
  eventType?: string | null;
  stateId?: string | null;
  cityId?: string | null;
  collegeId?: string | null;
  campaignId?: string | null;
  search?: string | null;
  /** Restrict to events where this ambassador is an organiser. */
  ambassadorId?: string | null;
  limit?: number;
}): Promise<EventListRow[]> {
  const db = getDb();
  const conditions = [eq(events.organisationId, input.organisationId)];

  if (input.status) conditions.push(eq(events.status, input.status));
  if (input.eventType) conditions.push(eq(events.eventType, input.eventType));
  if (input.stateId) conditions.push(eq(events.stateId, input.stateId));
  if (input.cityId) conditions.push(eq(events.cityId, input.cityId));
  if (input.collegeId) conditions.push(eq(events.collegeId, input.collegeId));
  if (input.campaignId) conditions.push(eq(events.campaignId, input.campaignId));
  if (input.search && input.search.trim().length > 0) {
    conditions.push(
      sql`${events.name} ilike ${`%${input.search.trim()}%`}`,
    );
  }
  if (input.ambassadorId) {
    conditions.push(
      inArray(
        events.id,
        db
          .select({ eventId: eventOrganisers.eventId })
          .from(eventOrganisers)
          .where(
            and(
              eq(eventOrganisers.organisationId, input.organisationId),
              eq(eventOrganisers.ambassadorId, input.ambassadorId),
            ),
          ),
      ),
    );
  }

  const rows = await db
    .select({
      id: events.id,
      name: events.name,
      eventType: events.eventType,
      status: events.status,
      format: events.format,
      startsAt: events.startsAt,
      cityName: cities.name,
      stateName: states.name,
      collegeName: colleges.name,
      campaignName: campaigns.name,
      organiserName: sql<
        string | null
      >`coalesce(${ambassadors.displayName}, ${users.name})`,
      registrations: sql<number>`(
        select count(*)::int from registrations r
        where r.event_id = "events"."id"
      )`,
      attendance: sql<number>`(
        select count(*)::int from event_attendance ea
        where ea.event_id = "events"."id"
      )`,
    })
    .from(events)
    .leftJoin(states, eq(events.stateId, states.id))
    .leftJoin(cities, eq(events.cityId, cities.id))
    .leftJoin(colleges, eq(events.collegeId, colleges.id))
    .leftJoin(campaigns, eq(events.campaignId, campaigns.id))
    .leftJoin(
      eventOrganisers,
      and(
        eq(eventOrganisers.eventId, events.id),
        eq(eventOrganisers.organiserRole, "primary"),
      ),
    )
    .leftJoin(ambassadors, eq(eventOrganisers.ambassadorId, ambassadors.id))
    .leftJoin(users, eq(eventOrganisers.devrelUserId, users.id))
    .where(and(...conditions))
    .orderBy(desc(events.startsAt), desc(events.createdAt))
    .limit(input.limit ?? 200);

  return rows;
}

export async function listEventsPage(input: {
  organisationId: string;
  status?: EventStatus | null;
  eventType?: string | null;
  stateId?: string | null;
  cityId?: string | null;
  collegeId?: string | null;
  campaignId?: string | null;
  search?: string | null;
  ambassadorId?: string | null;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<EventListRow>> {
  const db = getDb();
  const { page, pageSize, offset } = parsePagination({
    page: input.page,
    pageSize: input.pageSize,
  });
  const conditions = [eq(events.organisationId, input.organisationId)];
  if (input.status) conditions.push(eq(events.status, input.status));
  if (input.eventType) conditions.push(eq(events.eventType, input.eventType));
  if (input.stateId) conditions.push(eq(events.stateId, input.stateId));
  if (input.cityId) conditions.push(eq(events.cityId, input.cityId));
  if (input.collegeId) conditions.push(eq(events.collegeId, input.collegeId));
  if (input.campaignId) {
    conditions.push(eq(events.campaignId, input.campaignId));
  }
  if (input.search && input.search.trim().length > 0) {
    conditions.push(sql`${events.name} ilike ${`%${input.search.trim()}%`}`);
  }
  if (input.ambassadorId) {
    conditions.push(
      inArray(
        events.id,
        db
          .select({ eventId: eventOrganisers.eventId })
          .from(eventOrganisers)
          .where(
            and(
              eq(eventOrganisers.organisationId, input.organisationId),
              eq(eventOrganisers.ambassadorId, input.ambassadorId),
            ),
          ),
      ),
    );
  }
  const where = and(...conditions);
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: events.id,
        name: events.name,
        eventType: events.eventType,
        status: events.status,
        format: events.format,
        startsAt: events.startsAt,
        cityName: cities.name,
        stateName: states.name,
        collegeName: colleges.name,
        campaignName: campaigns.name,
        organiserName: sql<
          string | null
        >`coalesce(${ambassadors.displayName}, ${users.name})`,
        registrations: sql<number>`(
          select count(*)::int from registrations r
          where r.event_id = "events"."id"
        )`,
        attendance: sql<number>`(
          select count(*)::int from event_attendance ea
          where ea.event_id = "events"."id"
        )`,
      })
      .from(events)
      .leftJoin(states, eq(events.stateId, states.id))
      .leftJoin(cities, eq(events.cityId, cities.id))
      .leftJoin(colleges, eq(events.collegeId, colleges.id))
      .leftJoin(campaigns, eq(events.campaignId, campaigns.id))
      .leftJoin(
        eventOrganisers,
        and(
          eq(eventOrganisers.eventId, events.id),
          eq(eventOrganisers.organiserRole, "primary"),
        ),
      )
      .leftJoin(ambassadors, eq(eventOrganisers.ambassadorId, ambassadors.id))
      .leftJoin(users, eq(eventOrganisers.devrelUserId, users.id))
      .where(where)
      .orderBy(desc(events.startsAt), desc(events.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ total: count() }).from(events).where(where),
  ]);
  const total = Number(totalRows[0]?.total ?? 0);
  return { rows, ...buildPaginationMeta({ total, page, pageSize }) };
}

export type EventOrganiserRow = {
  id: string;
  role: "primary" | "co_organiser";
  ambassadorId: string | null;
  devrelUserId: string | null;
  name: string | null;
};

export type EventDetail = {
  id: string;
  organisationId: string;
  name: string;
  eventType: string;
  description: string | null;
  objectives: string | null;
  campaignId: string | null;
  campaignName: string | null;
  cohortId: string | null;
  stateId: string | null;
  stateName: string | null;
  cityId: string | null;
  cityName: string | null;
  collegeId: string | null;
  collegeName: string | null;
  venue: string | null;
  format: EventFormat;
  startsAt: Date | null;
  endsAt: Date | null;
  registrationUrl: string | null;
  capacity: number | null;
  status: EventStatus;
  createdByUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
  organisers: EventOrganiserRow[];
  report: {
    id: string;
    attendanceCount: number;
    newDevelopersCount: number;
    activatedDevelopersCount: number;
    projectSubmissionsCount: number;
    verifiedProjectsCount: number;
    reportText: string | null;
    lessonsLearned: string | null;
    evidence: EventEvidence | null;
    agentReview: EventReviewAgentResult | null;
    status: "submitted" | "approved" | "changes_requested" | "rejected";
    reviewedByUserId: string | null;
    reviewedAt: Date | null;
    updatedAt: Date;
  } | null;
  counts: {
    registrations: number;
    uniqueRegistrations: number;
    attendance: number;
    verifiedApiActivations: number;
    projectSubmissions: number;
    verifiedProjects: number;
  };
  registrationRows: Array<{
    id: string;
    participantId: string;
    participantName: string | null;
    registeredAt: Date;
  }>;
  attendanceRows: Array<{
    id: string;
    participantId: string;
    participantName: string | null;
    checkedInAt: Date;
    method: string | null;
  }>;
};

export async function getEventDetail(input: {
  organisationId: string;
  eventId: string;
  /** When set, the event must include this ambassador as an organiser. */
  ambassadorId?: string | null;
}): Promise<EventDetail> {
  const db = getDb();
  const [event] = await db
    .select({
      id: events.id,
      organisationId: events.organisationId,
      name: events.name,
      eventType: events.eventType,
      description: events.description,
      objectives: events.objectives,
      campaignId: events.campaignId,
      campaignName: campaigns.name,
      cohortId: events.cohortId,
      stateId: events.stateId,
      stateName: states.name,
      cityId: events.cityId,
      cityName: cities.name,
      collegeId: events.collegeId,
      collegeName: colleges.name,
      venue: events.venue,
      format: events.format,
      startsAt: events.startsAt,
      endsAt: events.endsAt,
      registrationUrl: events.registrationUrl,
      capacity: events.capacity,
      status: events.status,
      createdByUserId: events.createdByUserId,
      createdAt: events.createdAt,
      updatedAt: events.updatedAt,
    })
    .from(events)
    .leftJoin(states, eq(events.stateId, states.id))
    .leftJoin(cities, eq(events.cityId, cities.id))
    .leftJoin(colleges, eq(events.collegeId, colleges.id))
    .leftJoin(campaigns, eq(events.campaignId, campaigns.id))
    .where(
      and(
        eq(events.id, input.eventId),
        eq(events.organisationId, input.organisationId),
      ),
    )
    .limit(1);

  if (!event) {
    throw new EventNotFoundError("Event not found in this organisation.");
  }

  const organiserRows = await db
    .select({
      id: eventOrganisers.id,
      role: eventOrganisers.organiserRole,
      ambassadorId: eventOrganisers.ambassadorId,
      devrelUserId: eventOrganisers.devrelUserId,
      ambassadorName: ambassadors.displayName,
      devrelName: users.name,
    })
    .from(eventOrganisers)
    .leftJoin(ambassadors, eq(eventOrganisers.ambassadorId, ambassadors.id))
    .leftJoin(users, eq(eventOrganisers.devrelUserId, users.id))
    .where(eq(eventOrganisers.eventId, event.id));

  if (
    input.ambassadorId &&
    !organiserRows.some((row) => row.ambassadorId === input.ambassadorId)
  ) {
    throw new EventNotFoundError("Event not found for this ambassador.");
  }

  const [report] = await db
    .select()
    .from(eventReports)
    .where(eq(eventReports.eventId, event.id))
    .limit(1);

  const [
    registrationRows,
    attendanceRows,
    activationRows,
    projectRows,
    registrationCountRows,
    attendanceCountRows,
  ] = await Promise.all([
    db
      .select({
        id: registrations.id,
        participantId: registrations.participantId,
        participantName: participants.displayName,
        registeredAt: registrations.registeredAt,
      })
      .from(registrations)
      .leftJoin(
        participants,
        eq(registrations.participantId, participants.id),
      )
      .where(eq(registrations.eventId, event.id))
      .orderBy(desc(registrations.registeredAt))
      .limit(200),
    db
      .select({
        id: eventAttendance.id,
        participantId: eventAttendance.participantId,
        participantName: participants.displayName,
        checkedInAt: eventAttendance.checkedInAt,
        method: eventAttendance.method,
      })
      .from(eventAttendance)
      .leftJoin(
        participants,
        eq(eventAttendance.participantId, participants.id),
      )
      .where(eq(eventAttendance.eventId, event.id))
      .orderBy(desc(eventAttendance.checkedInAt))
      .limit(200),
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
          eq(canonicalEvents.eventRecordId, event.id),
          eq(canonicalEvents.eventName, "first_api_call_succeeded"),
        ),
      ),
    db
      .select({
        id: projectSubmissions.id,
        status: projectSubmissions.status,
      })
      .from(projectSubmissions)
      .where(eq(projectSubmissions.eventId, event.id)),
    db
      .select({
        registrations: sql<number>`count(*)::int`,
        uniqueRegistrations: sql<number>`count(distinct ${registrations.participantId})::int`,
      })
      .from(registrations)
      .where(
        and(
          eq(registrations.organisationId, input.organisationId),
          eq(registrations.eventId, event.id),
        ),
      ),
    db
      .select({ attendance: sql<number>`count(*)::int` })
      .from(eventAttendance)
      .where(
        and(
          eq(eventAttendance.organisationId, input.organisationId),
          eq(eventAttendance.eventId, event.id),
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

  return {
    ...event,
    organisers: organiserRows.map((row) => ({
      id: row.id,
      role: row.role,
      ambassadorId: row.ambassadorId,
      devrelUserId: row.devrelUserId,
      name: row.ambassadorName ?? row.devrelName,
    })),
    report: report
      ? {
          id: report.id,
          attendanceCount: report.attendanceCount,
          newDevelopersCount: report.newDevelopersCount,
          activatedDevelopersCount: report.activatedDevelopersCount,
          projectSubmissionsCount: report.projectSubmissionsCount,
          verifiedProjectsCount: report.verifiedProjectsCount,
          reportText: report.reportText,
          lessonsLearned: report.lessonsLearned,
          evidence: report.evidence ?? null,
          agentReview: report.agentReview ?? null,
          status: report.status,
          reviewedByUserId: report.reviewedByUserId,
          reviewedAt: report.reviewedAt,
          updatedAt: report.updatedAt,
        }
      : null,
    counts: {
      registrations: registrationCountRows[0]?.registrations ?? 0,
      uniqueRegistrations:
        registrationCountRows[0]?.uniqueRegistrations ?? 0,
      attendance: attendanceCountRows[0]?.attendance ?? 0,
      verifiedApiActivations: verifiedActivationParticipants.size,
      projectSubmissions: projectRows.length,
      verifiedProjects: projectRows.filter((row) => row.status === "approved")
        .length,
    },
    registrationRows,
    attendanceRows,
  };
}

type DbExecutor =
  | ReturnType<typeof getDb>
  | Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];

async function loadEventForUpdate(
  tx: DbExecutor,
  organisationId: string,
  eventId: string,
) {
  const [event] = await tx
    .select({
      id: events.id,
      status: events.status,
      name: events.name,
      createdByUserId: events.createdByUserId,
    })
    .from(events)
    .where(
      and(
        eq(events.id, eventId),
        eq(events.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (!event) {
    throw new EventNotFoundError("Event not found in this organisation.");
  }
  return event;
}

async function primaryAmbassadorForEvent(
  tx: DbExecutor,
  eventId: string,
): Promise<string | null> {
  const [organiser] = await tx
    .select({ ambassadorId: eventOrganisers.ambassadorId })
    .from(eventOrganisers)
    .where(
      and(
        eq(eventOrganisers.eventId, eventId),
        eq(eventOrganisers.organiserRole, "primary"),
      ),
    )
    .limit(1);
  return organiser?.ambassadorId ?? null;
}

/** Ambassador submits a draft event for DevRel review. */
export async function submitEvent(input: {
  organisationId: string;
  eventId: string;
  actorUserId: string;
  actorAmbassadorId: string;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    const event = await loadEventForUpdate(
      tx,
      input.organisationId,
      input.eventId,
    );
    const primaryAmbassadorId = await primaryAmbassadorForEvent(
      tx,
      input.eventId,
    );
    if (primaryAmbassadorId !== input.actorAmbassadorId) {
      throw new EventNotFoundError("Event not found for this ambassador.");
    }
    if (!canTransitionEventStatus(event.status, "submitted")) {
      throw new EventWorkflowError(
        `An event in ${event.status} status cannot be submitted.`,
      );
    }
    await tx
      .update(events)
      .set({ status: "submitted", updatedAt: new Date() })
      .where(eq(events.id, event.id));
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      actorAmbassadorId: input.actorAmbassadorId,
      action: "event.submitted",
      resourceType: "event",
      resourceId: event.id,
      metadata: { from: event.status, to: "submitted" },
    });
    await tx.insert(notifications).values({
      organisationId: input.organisationId,
      type: "event_submitted",
      title: "Event submitted for approval",
      body: `${event.name} is waiting for DevRel review.`,
    });
  });
  await bumpAnalyticsVersion(input.organisationId);
}

export type EventReviewDecision = "approve" | "reject" | "request_changes";

/** DevRel manager approves, rejects or requests changes on a submitted event. */
export async function reviewEvent(input: {
  organisationId: string;
  eventId: string;
  reviewerUserId: string;
  decision: EventReviewDecision;
  reason?: string | null;
}): Promise<void> {
  const db = getDb();
  const target: EventStatus =
    input.decision === "approve"
      ? "approved"
      : input.decision === "reject"
        ? "rejected"
        : "draft";

  await db.transaction(async (tx) => {
    const event = await loadEventForUpdate(
      tx,
      input.organisationId,
      input.eventId,
    );
    if (!canTransitionEventStatus(event.status, target)) {
      throw new EventWorkflowError(
        `An event in ${event.status} status cannot move to ${target}.`,
      );
    }
    await tx
      .update(events)
      .set({ status: target, updatedAt: new Date() })
      .where(eq(events.id, event.id));
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.reviewerUserId,
      action: "event.reviewed",
      resourceType: "event",
      resourceId: event.id,
      metadata: {
        decision: input.decision,
        from: event.status,
        to: target,
        reason: input.reason ?? null,
      },
    });
    const primaryAmbassadorId = await primaryAmbassadorForEvent(
      tx,
      event.id,
    );
    await tx.insert(notifications).values({
      organisationId: input.organisationId,
      ambassadorId: primaryAmbassadorId,
      type: "event_reviewed",
      title:
        input.decision === "approve"
          ? "Event approved"
          : input.decision === "reject"
            ? "Event rejected"
            : "Changes requested on event",
      body: `${event.name}: ${input.reason ?? input.decision}`,
    });
  });
  await bumpAnalyticsVersion(input.organisationId);
}

/** Marks an approved event as completed after it has taken place. */
export async function completeEvent(input: {
  organisationId: string;
  eventId: string;
  actorUserId: string;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    const event = await loadEventForUpdate(
      tx,
      input.organisationId,
      input.eventId,
    );
    if (!canTransitionEventStatus(event.status, "completed")) {
      throw new EventWorkflowError(
        `An event in ${event.status} status cannot be completed.`,
      );
    }
    await tx
      .update(events)
      .set({ status: "completed", updatedAt: new Date() })
      .where(eq(events.id, event.id));
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "event.completed",
      resourceType: "event",
      resourceId: event.id,
      metadata: { from: event.status, to: "completed" },
    });
  });
  await bumpAnalyticsVersion(input.organisationId);
}

export async function cancelEvent(input: {
  organisationId: string;
  eventId: string;
  actorUserId: string;
  actorAmbassadorId?: string | null;
  reason?: string | null;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    const event = await loadEventForUpdate(
      tx,
      input.organisationId,
      input.eventId,
    );
    if (input.actorAmbassadorId) {
      const primaryAmbassadorId = await primaryAmbassadorForEvent(
        tx,
        event.id,
      );
      if (primaryAmbassadorId !== input.actorAmbassadorId) {
        throw new EventNotFoundError("Event not found for this ambassador.");
      }
    }
    if (!canTransitionEventStatus(event.status, "cancelled")) {
      throw new EventWorkflowError(
        `An event in ${event.status} status cannot be cancelled.`,
      );
    }
    await tx
      .update(events)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(events.id, event.id));
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "event.cancelled",
      resourceType: "event",
      resourceId: event.id,
      metadata: { from: event.status, reason: input.reason ?? null },
    });
  });
  await bumpAnalyticsVersion(input.organisationId);
}

export type SubmitEventReportInput = {
  organisationId: string;
  eventId: string;
  actorUserId: string;
  actorAmbassadorId?: string | null;
  attendanceCount: number;
  newDevelopersCount: number;
  activatedDevelopersCount: number;
  projectSubmissionsCount: number;
  verifiedProjectsCount: number;
  reportText?: string | null;
  lessonsLearned?: string | null;
  evidence?: EventEvidence | null;
};

/**
 * Submits or resubmits the post-event report. The review agent drafts a
 * recommendation from the rubric and tracked records; a manager still
 * decides. Approved reports are never silently overwritten.
 */
export async function submitEventReport(
  input: SubmitEventReportInput,
): Promise<{ reportId: string; agentReview: EventReviewAgentResult }> {
  const db = getDb();
  const aiSettings = await getOrganisationAiSettings(input.organisationId);

  // Read and validate outside the transaction so the Sarvam review does not
  // hold a database connection open while waiting on the network.
  const event = await loadEventForUpdate(
    db,
    input.organisationId,
    input.eventId,
  );
  if (input.actorAmbassadorId) {
    const primaryAmbassadorId = await primaryAmbassadorForEvent(db, event.id);
    if (primaryAmbassadorId !== input.actorAmbassadorId) {
      throw new EventNotFoundError("Event not found for this ambassador.");
    }
  }
  if (event.status !== "approved" && event.status !== "completed") {
    throw new EventWorkflowError(
      "Reports can only be submitted for approved or completed events.",
    );
  }

  const [existing] = await db
    .select({ id: eventReports.id, status: eventReports.status })
    .from(eventReports)
    .where(eq(eventReports.eventId, event.id))
    .limit(1);
  if (existing?.status === "approved") {
    throw new EventWorkflowError(
      "This report is already approved. Ask a manager to reopen the event before changing it.",
    );
  }

  const [registrationCount, attendanceCount, projectCount, verifiedProjectCount] =
    await Promise.all([
      db
        .select({
          total: sql<number>`count(distinct ${registrations.participantId})::int`,
        })
        .from(registrations)
        .where(eq(registrations.eventId, event.id)),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(eventAttendance)
        .where(eq(eventAttendance.eventId, event.id)),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(projectSubmissions)
        .where(eq(projectSubmissions.eventId, event.id)),
      db
        .select({ total: sql<number>`count(*)::int` })
        .from(projectSubmissions)
        .where(
          and(
            eq(projectSubmissions.eventId, event.id),
            eq(projectSubmissions.status, "approved"),
          ),
        ),
    ]);

  const activationRows = await db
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
        eq(canonicalEvents.eventRecordId, event.id),
        eq(canonicalEvents.eventName, "first_api_call_succeeded"),
      ),
    );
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

  const reviewInput = {
    organisationId: input.organisationId,
    evidence: input.evidence ?? null,
    reportText: input.reportText ?? null,
    lessonsLearned: input.lessonsLearned ?? null,
    claimed: {
      attendanceCount: input.attendanceCount,
      newDevelopersCount: input.newDevelopersCount,
      activatedDevelopersCount: input.activatedDevelopersCount,
      projectSubmissionsCount: input.projectSubmissionsCount,
      verifiedProjectsCount: input.verifiedProjectsCount,
    },
    tracked: {
      registrations: registrationCount[0]?.total ?? 0,
      attendance: attendanceCount[0]?.total ?? 0,
      verifiedApiActivations: verifiedActivationParticipants.size,
      projectSubmissions: projectCount[0]?.total ?? 0,
      verifiedProjects: verifiedProjectCount[0]?.total ?? 0,
    },
  };
  const deterministicReview = buildEventReviewDraft(reviewInput);
  const liveReview = await runLiveEventReview({
    ...reviewInput,
    primaryChatModel: aiSettings.primaryChatModel,
    fallbackChatModel: aiSettings.fallbackChatModel,
  });
  const agentReview = liveReview ?? deterministicReview;

  return db.transaction(async (tx) => {
    const lockedEvent = await loadEventForUpdate(
      tx,
      input.organisationId,
      input.eventId,
    );
    if (input.actorAmbassadorId) {
      const primaryAmbassadorId = await primaryAmbassadorForEvent(
        tx,
        lockedEvent.id,
      );
      if (primaryAmbassadorId !== input.actorAmbassadorId) {
        throw new EventNotFoundError("Event not found for this ambassador.");
      }
    }
    if (
      lockedEvent.status !== "approved" &&
      lockedEvent.status !== "completed"
    ) {
      throw new EventWorkflowError(
        "Reports can only be submitted for approved or completed events.",
      );
    }

    const [currentReport] = await tx
      .select({ id: eventReports.id, status: eventReports.status })
      .from(eventReports)
      .where(eq(eventReports.eventId, lockedEvent.id))
      .limit(1);
    if (currentReport?.status === "approved") {
      throw new EventWorkflowError(
        "This report is already approved. Ask a manager to reopen the event before changing it.",
      );
    }

    const values = {
      organisationId: input.organisationId,
      eventId: lockedEvent.id,
      attendanceCount: input.attendanceCount,
      newDevelopersCount: input.newDevelopersCount,
      activatedDevelopersCount: input.activatedDevelopersCount,
      projectSubmissionsCount: input.projectSubmissionsCount,
      verifiedProjectsCount: input.verifiedProjectsCount,
      reportText: input.reportText?.trim() || null,
      lessonsLearned: input.lessonsLearned?.trim() || null,
      evidence: input.evidence ?? null,
      agentReview,
      status: "submitted" as const,
      reviewedByUserId: null,
      reviewedAt: null,
      updatedAt: new Date(),
    };

    let reportId: string;
    if (currentReport) {
      await tx
        .update(eventReports)
        .set(values)
        .where(eq(eventReports.id, currentReport.id));
      reportId = currentReport.id;
    } else {
      const [inserted] = await tx
        .insert(eventReports)
        .values(values)
        .returning({ id: eventReports.id });
      reportId = inserted.id;
    }

    if (lockedEvent.status === "approved") {
      await tx
        .update(events)
        .set({ status: "completed", updatedAt: new Date() })
        .where(eq(events.id, lockedEvent.id));
    }

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      actorAmbassadorId: input.actorAmbassadorId ?? null,
      action: "event.report_submitted",
      resourceType: "event_report",
      resourceId: reportId,
      metadata: {
        eventId: lockedEvent.id,
        agentRecommendation: agentReview.recommendation,
        agentConfidence: agentReview.confidence,
        agentModelId: agentReview.modelId,
        prismModelId: agentReview.prismModelId ?? null,
        liveModelCall: agentReview.liveModelCall,
        flagCount: agentReview.flags?.length ?? 0,
      },
    });
    await tx.insert(notifications).values({
      organisationId: input.organisationId,
      type: "event_report_submitted",
      title: "Event report submitted",
      body: `${lockedEvent.name} has a report waiting for review.`,
    });

    await bumpAnalyticsVersion(input.organisationId);
    return { reportId, agentReview };
  });
}

export type EventReportReviewDecision =
  | "approve"
  | "request_changes"
  | "reject";

/** Manager makes the final decision on an event report. */
export async function reviewEventReport(input: {
  organisationId: string;
  eventId: string;
  reviewerUserId: string;
  decision: EventReportReviewDecision;
  reason?: string | null;
}): Promise<void> {
  const db = getDb();
  const target =
    input.decision === "approve"
      ? "approved"
      : input.decision === "request_changes"
        ? "changes_requested"
        : "rejected";

  await db.transaction(async (tx) => {
    const event = await loadEventForUpdate(
      tx,
      input.organisationId,
      input.eventId,
    );
    const [report] = await tx
      .select({ id: eventReports.id, status: eventReports.status })
      .from(eventReports)
      .where(eq(eventReports.eventId, event.id))
      .limit(1);
    if (!report) {
      throw new EventNotFoundError("No report exists for this event yet.");
    }
    if (report.status === "approved" && input.decision !== "approve") {
      throw new EventWorkflowError(
        "An approved report cannot be rejected or sent back.",
      );
    }
    await tx
      .update(eventReports)
      .set({
        status: target,
        reviewedByUserId: input.reviewerUserId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(eventReports.id, report.id));
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.reviewerUserId,
      action: "event.report_reviewed",
      resourceType: "event_report",
      resourceId: report.id,
      metadata: {
        eventId: event.id,
        decision: input.decision,
        from: report.status,
        to: target,
        reason: input.reason ?? null,
      },
    });
    const primaryAmbassadorId = await primaryAmbassadorForEvent(
      tx,
      event.id,
    );
    await tx.insert(notifications).values({
      organisationId: input.organisationId,
      ambassadorId: primaryAmbassadorId,
      type: "event_report_reviewed",
      title:
        input.decision === "approve"
          ? "Event report approved"
          : input.decision === "reject"
            ? "Event report rejected"
            : "Changes requested on event report",
      body: `${event.name}: ${input.reason ?? input.decision}`,
    });
  });
  await bumpAnalyticsVersion(input.organisationId);
}

/** Organisation-scoped participant options for registration/attendance forms. */
export async function listParticipants(
  organisationId: string,
): Promise<
  Array<{
    id: string;
    displayName: string | null;
    emailProtected: string | null;
    createdAt: Date;
  }>
> {
  const db = getDb();
  return db
    .select({
      id: participants.id,
      displayName: participants.displayName,
      emailProtected: participants.emailProtected,
      createdAt: participants.createdAt,
    })
    .from(participants)
    .where(eq(participants.organisationId, organisationId))
    .orderBy(desc(participants.createdAt))
    .limit(200);
}

/** Creates a participant record for registration/attendance tracking. */
export async function createParticipant(input: {
  organisationId: string;
  displayName?: string | null;
  emailProtected?: string | null;
  externalSubjectId?: string | null;
}): Promise<{ id: string }> {
  const db = getDb();
  const [participant] = await db
    .insert(participants)
    .values({
      organisationId: input.organisationId,
      displayName: input.displayName?.trim() || null,
      emailProtected: input.emailProtected?.trim() || null,
      externalSubjectId: input.externalSubjectId?.trim() || null,
    })
    .returning({ id: participants.id });
  await bumpAnalyticsVersion(input.organisationId);
  return participant;
}

async function assertEventAndParticipant(
  tx: Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0],
  organisationId: string,
  eventId: string,
  participantId: string,
) {
  const [event] = await tx
    .select({ id: events.id })
    .from(events)
    .where(
      and(eq(events.id, eventId), eq(events.organisationId, organisationId)),
    )
    .limit(1);
  if (!event) {
    throw new EventNotFoundError("Event not found in this organisation.");
  }
  const [participant] = await tx
    .select({ id: participants.id })
    .from(participants)
    .where(
      and(
        eq(participants.id, participantId),
        eq(participants.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (!participant) {
    throw new EventValidationError(
      "Participant not found in this organisation.",
    );
  }
}

/**
 * Adds a registration with deduplication on (event, participant). Returns
 * created=false when the participant was already registered.
 */
export async function addRegistration(input: {
  organisationId: string;
  eventId: string;
  participantId: string;
  campaignId?: string | null;
  campaignSourceId?: string | null;
  registeredAt?: Date;
}): Promise<{ id: string; created: boolean }> {
  const db = getDb();
  return db.transaction(async (tx) => {
    await assertEventAndParticipant(
      tx,
      input.organisationId,
      input.eventId,
      input.participantId,
    );
    if (input.campaignId) {
      await assertCampaignInOrganisation(
        tx,
        input.organisationId,
        input.campaignId,
      );
    }
    if (input.campaignSourceId) {
      await assertCampaignSourceInOrganisation(
        tx,
        input.organisationId,
        input.campaignSourceId,
        input.campaignId ?? null,
      );
    }
    const [inserted] = await tx
      .insert(registrations)
      .values({
        organisationId: input.organisationId,
        eventId: input.eventId,
        participantId: input.participantId,
        campaignId: input.campaignId ?? null,
        campaignSourceId: input.campaignSourceId ?? null,
        registeredAt: input.registeredAt ?? new Date(),
      })
      .onConflictDoNothing({
        target: [registrations.eventId, registrations.participantId],
      })
      .returning({ id: registrations.id });
    if (inserted) {
      await bumpAnalyticsVersion(input.organisationId);
      return { id: inserted.id, created: true };
    }
    const [existing] = await tx
      .select({ id: registrations.id })
      .from(registrations)
      .where(
        and(
          eq(registrations.eventId, input.eventId),
          eq(registrations.participantId, input.participantId),
        ),
      )
      .limit(1);
    return { id: existing.id, created: false };
  });
}

/**
 * Adds an attendance check-in with deduplication on (event, participant).
 * Attendance is tracked separately from registration.
 */
export async function addAttendance(input: {
  organisationId: string;
  eventId: string;
  participantId: string;
  checkedInAt?: Date;
  method?: string | null;
  verifiedByUserId?: string | null;
}): Promise<{ id: string; created: boolean }> {
  const db = getDb();
  return db.transaction(async (tx) => {
    await assertEventAndParticipant(
      tx,
      input.organisationId,
      input.eventId,
      input.participantId,
    );
    const [inserted] = await tx
      .insert(eventAttendance)
      .values({
        organisationId: input.organisationId,
        eventId: input.eventId,
        participantId: input.participantId,
        checkedInAt: input.checkedInAt ?? new Date(),
        method: input.method ?? "organiser",
        verifiedByUserId: input.verifiedByUserId ?? null,
      })
      .onConflictDoNothing({
        target: [eventAttendance.eventId, eventAttendance.participantId],
      })
      .returning({ id: eventAttendance.id });
    if (inserted) {
      await bumpAnalyticsVersion(input.organisationId);
      return { id: inserted.id, created: true };
    }
    const [existing] = await tx
      .select({ id: eventAttendance.id })
      .from(eventAttendance)
      .where(
        and(
          eq(eventAttendance.eventId, input.eventId),
          eq(eventAttendance.participantId, input.participantId),
        ),
      )
      .limit(1);
    return { id: existing.id, created: false };
  });
}

export type EventStatusCounts = Record<EventStatus, number> & {
  total: number;
};

export async function countEventsByStatus(
  organisationId: string,
): Promise<EventStatusCounts> {
  const db = getDb();
  const rows = await db
    .select({ status: events.status, total: sql<number>`count(*)::int` })
    .from(events)
    .where(eq(events.organisationId, organisationId))
    .groupBy(events.status);
  const counts: EventStatusCounts = {
    total: 0,
    draft: 0,
    submitted: 0,
    approved: 0,
    rejected: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const row of rows) {
    counts[row.status] = row.total;
    counts.total += row.total;
  }
  return counts;
}

export type EventTypePerformanceRow = {
  eventType: string;
  events: number;
  totalRegistrations: number;
  uniqueRegistrations: number;
  attendance: number;
  attendanceConversion: number | null;
  newDevelopers: number;
  reportedActivatedDevelopers: number;
  verifiedApiActivations: number;
  projectSubmissions: number;
  verifiedProjects: number;
  repeatParticipants: number;
  avgRegistrationsPerEvent: number;
  avgAttendancePerEvent: number;
  avgVerifiedActivationsPerEvent: number;
  monthlyTrend: Array<{
    month: string;
    events: number;
    registrations: number;
    attendance: number;
  }>;
};

function monthKeyInIndia(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "00";
  return `${year}-${month}`;
}

/**
 * Event type performance matrix. Only approved and completed events count;
 * verified API activations come exclusively from verified integration or
 * admin events. Claimed report activations are shown separately and never
 * mixed with verified telemetry.
 */
export async function getEventTypePerformance(input: {
  organisationId: string;
  from?: Date | null;
  to?: Date | null;
  stateId?: string | null;
  cityId?: string | null;
  collegeId?: string | null;
  campaignId?: string | null;
}): Promise<EventTypePerformanceRow[]> {
  const db = getDb();
  const conditions = [
    eq(events.organisationId, input.organisationId),
    inArray(events.status, ["approved", "completed"]),
  ];
  if (input.from) conditions.push(gte(events.startsAt, input.from));
  if (input.to) conditions.push(lte(events.startsAt, input.to));
  if (input.stateId) conditions.push(eq(events.stateId, input.stateId));
  if (input.cityId) conditions.push(eq(events.cityId, input.cityId));
  if (input.collegeId) conditions.push(eq(events.collegeId, input.collegeId));
  if (input.campaignId) conditions.push(eq(events.campaignId, input.campaignId));

  const officialEvents = await db
    .select({
      id: events.id,
      eventType: events.eventType,
      startsAt: events.startsAt,
    })
    .from(events)
    .where(and(...conditions));

  if (officialEvents.length === 0) {
    return [];
  }

  const eventIds = officialEvents.map((event) => event.id);
  const eventById = new Map(officialEvents.map((event) => [event.id, event]));
  const eventTypeById = new Map(
    officialEvents.map((event) => [event.id, event.eventType]),
  );

  const [
    registrationRows,
    attendanceRows,
    reportRows,
    activationRows,
    projectRows,
  ] = await Promise.all([
    db
      .select({
        eventId: registrations.eventId,
        participantId: registrations.participantId,
      })
      .from(registrations)
      .where(inArray(registrations.eventId, eventIds)),
    db
      .select({
        eventId: eventAttendance.eventId,
        participantId: eventAttendance.participantId,
      })
      .from(eventAttendance)
      .where(inArray(eventAttendance.eventId, eventIds)),
    db
      .select({
        eventId: eventReports.eventId,
        newDevelopersCount: eventReports.newDevelopersCount,
        activatedDevelopersCount: eventReports.activatedDevelopersCount,
      })
      .from(eventReports)
      .where(
        and(
          inArray(eventReports.eventId, eventIds),
          eq(eventReports.status, "approved"),
        ),
      ),
    db
      .select({
        eventRecordId: canonicalEvents.eventRecordId,
        participantId: canonicalEvents.participantId,
        eventName: canonicalEvents.eventName,
        sourceType: canonicalEvents.sourceType,
        verificationStatus: canonicalEvents.verificationStatus,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, input.organisationId),
          inArray(canonicalEvents.eventRecordId, eventIds),
          eq(canonicalEvents.eventName, "first_api_call_succeeded"),
        ),
      ),
    db
      .select({
        eventId: projectSubmissions.eventId,
        status: projectSubmissions.status,
      })
      .from(projectSubmissions)
      .where(inArray(projectSubmissions.eventId, eventIds)),
  ]);

  type Accumulator = {
    events: number;
    totalRegistrations: number;
    registrationParticipants: Set<string>;
    attendance: number;
    attendanceParticipants: Set<string>;
    attendanceEventsByParticipant: Map<string, Set<string>>;
    newDevelopers: number;
    reportedActivatedDevelopers: number;
    verifiedActivationParticipants: Set<string>;
    projectSubmissions: number;
    verifiedProjects: number;
    monthly: Map<
      string,
      { events: number; registrations: number; attendance: number }
    >;
  };

  const byType = new Map<string, Accumulator>();
  const ensure = (eventType: string): Accumulator => {
    let acc = byType.get(eventType);
    if (!acc) {
      acc = {
        events: 0,
        totalRegistrations: 0,
        registrationParticipants: new Set(),
        attendance: 0,
        attendanceParticipants: new Set(),
        attendanceEventsByParticipant: new Map(),
        newDevelopers: 0,
        reportedActivatedDevelopers: 0,
        verifiedActivationParticipants: new Set(),
        projectSubmissions: 0,
        verifiedProjects: 0,
        monthly: new Map(),
      };
      byType.set(eventType, acc);
    }
    return acc;
  };

  for (const event of officialEvents) {
    const acc = ensure(event.eventType);
    acc.events += 1;
    if (event.startsAt) {
      const key = monthKeyInIndia(event.startsAt);
      const bucket = acc.monthly.get(key) ?? {
        events: 0,
        registrations: 0,
        attendance: 0,
      };
      bucket.events += 1;
      acc.monthly.set(key, bucket);
    }
  }

  for (const row of registrationRows) {
    if (!row.eventId) continue;
    const type = eventTypeById.get(row.eventId);
    if (!type) continue;
    const acc = ensure(type);
    acc.totalRegistrations += 1;
    acc.registrationParticipants.add(row.participantId);
    const event = eventById.get(row.eventId);
    if (event?.startsAt) {
      const key = monthKeyInIndia(event.startsAt);
      const bucket = acc.monthly.get(key) ?? {
        events: 0,
        registrations: 0,
        attendance: 0,
      };
      bucket.registrations += 1;
      acc.monthly.set(key, bucket);
    }
  }

  for (const row of attendanceRows) {
    const type = eventTypeById.get(row.eventId);
    if (!type) continue;
    const acc = ensure(type);
    acc.attendance += 1;
    acc.attendanceParticipants.add(row.participantId);
    const eventsForParticipant =
      acc.attendanceEventsByParticipant.get(row.participantId) ?? new Set();
    eventsForParticipant.add(row.eventId);
    acc.attendanceEventsByParticipant.set(
      row.participantId,
      eventsForParticipant,
    );
    const event = eventById.get(row.eventId);
    if (event?.startsAt) {
      const key = monthKeyInIndia(event.startsAt);
      const bucket = acc.monthly.get(key) ?? {
        events: 0,
        registrations: 0,
        attendance: 0,
      };
      bucket.attendance += 1;
      acc.monthly.set(key, bucket);
    }
  }

  for (const row of reportRows) {
    const type = eventTypeById.get(row.eventId);
    if (!type) continue;
    const acc = ensure(type);
    acc.newDevelopers += row.newDevelopersCount;
    acc.reportedActivatedDevelopers += row.activatedDevelopersCount;
  }

  for (const row of activationRows) {
    if (!row.eventRecordId || !row.participantId) continue;
    const type = eventTypeById.get(row.eventRecordId);
    if (!type) continue;
    if (
      isVerifiedApiActivation({
        eventName: row.eventName,
        sourceType: row.sourceType,
        verificationStatus: row.verificationStatus,
      })
    ) {
      ensure(type).verifiedActivationParticipants.add(row.participantId);
    }
  }

  for (const row of projectRows) {
    if (!row.eventId) continue;
    const type = eventTypeById.get(row.eventId);
    if (!type) continue;
    const acc = ensure(type);
    acc.projectSubmissions += 1;
    if (row.status === "approved") {
      acc.verifiedProjects += 1;
    }
  }

  const result: EventTypePerformanceRow[] = [];
  for (const [eventType, acc] of byType) {
    const uniqueRegistrations = acc.registrationParticipants.size;
    const attendanceConversion =
      uniqueRegistrations > 0 ? acc.attendance / uniqueRegistrations : null;
    const repeatParticipants = Array.from(
      acc.attendanceEventsByParticipant.values(),
    ).filter((set) => set.size > 1).length;
    result.push({
      eventType,
      events: acc.events,
      totalRegistrations: acc.totalRegistrations,
      uniqueRegistrations,
      attendance: acc.attendance,
      attendanceConversion,
      newDevelopers: acc.newDevelopers,
      reportedActivatedDevelopers: acc.reportedActivatedDevelopers,
      verifiedApiActivations: acc.verifiedActivationParticipants.size,
      projectSubmissions: acc.projectSubmissions,
      verifiedProjects: acc.verifiedProjects,
      repeatParticipants,
      avgRegistrationsPerEvent:
        acc.events > 0 ? acc.totalRegistrations / acc.events : 0,
      avgAttendancePerEvent:
        acc.events > 0 ? acc.attendance / acc.events : 0,
      avgVerifiedActivationsPerEvent:
        acc.events > 0
          ? acc.verifiedActivationParticipants.size / acc.events
          : 0,
      monthlyTrend: Array.from(acc.monthly.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, value]) => ({ month, ...value })),
    });
  }

  return result.sort((a, b) => b.events - a.events);
}

/** Events that have an approved report or are waiting for one. */
export async function listEventsNeedingReports(
  organisationId: string,
): Promise<Array<{ id: string; name: string; status: EventStatus }>> {
  const db = getDb();
  return db
    .select({ id: events.id, name: events.name, status: events.status })
    .from(events)
    .leftJoin(eventReports, eq(eventReports.eventId, events.id))
    .where(
      and(
        eq(events.organisationId, organisationId),
        inArray(events.status, ["approved", "completed"]),
        or(
          isNull(eventReports.id),
          inArray(eventReports.status, ["changes_requested", "rejected"]),
        ),
      ),
    )
    .orderBy(asc(events.startsAt))
    .limit(50);
}
