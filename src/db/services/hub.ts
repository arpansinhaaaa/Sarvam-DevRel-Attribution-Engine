import {
  and,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  lte,
  ne,
  sql,
} from "drizzle-orm";
import { getDb } from "@/db";
import {
  ambassadorScoreConfigs,
  ambassadorScoreSnapshots,
  ambassadorStatusHistory,
  ambassadors,
  auditLogs,
  canonicalEvents,
  cities,
  colleges,
  eventAttendance,
  eventOrganisers,
  eventReports,
  events,
  projectSubmissions,
  referralRelationships,
  registrations,
  states,
} from "@/db/schema";
import type { ScoreFactorDetail } from "@/db/schema/scoring";
import { getActiveActivationDefinition } from "@/db/services/activation";
import {
  activationTimeForParticipant,
  type ActivationBlueprint,
  type ActivationEvent,
} from "@/lib/activation-blueprint";
import { cachedAnalytics } from "@/lib/analytics-cache";
import { monthKeyInIndia } from "@/lib/format";
import { withSlowQueryLog } from "@/lib/query-timing";
import type { AmbassadorStatus } from "@/lib/rbac";
import {
  computePotentialScore,
  computeRisingPotential,
  consistencyScore,
  DEFAULT_SCORE_WEIGHTS,
  MIN_ATTENDANCE_CONVERSION_SAMPLE,
  normaliseWeights,
  percentileRank,
  rateToScore,
  SCORE_FACTOR_KEYS,
  type ScoreFactorInput,
  type ScoreFactorKey,
} from "@/lib/scoring";

export const SCORE_RUBRIC_VERSION = "score-rubric-v1";

export type HubFilters = {
  organisationId: string;
  from?: Date | null;
  to?: Date | null;
  stateId?: string | null;
  cityId?: string | null;
  collegeId?: string | null;
  eventType?: string | null;
  campaignId?: string | null;
  status?: AmbassadorStatus | null;
  /** Overrides the saved Activation Blueprint, used by previews. */
  activationBlueprint?: ActivationBlueprint;
};

export type AmbassadorMetrics = {
  ambassadorId: string;
  displayName: string;
  status: AmbassadorStatus;
  joinDate: Date | null;
  stateId: string | null;
  stateName: string | null;
  stateCode: string | null;
  cityId: string | null;
  cityName: string | null;
  collegeId: string | null;
  collegeName: string | null;
  events: number;
  approvedEvents: number;
  activeMonths: number;
  onTimeReports: number;
  registrations: number;
  uniqueRegistrations: number;
  attendance: number;
  attendanceConversion: number | null;
  developersAcquired: number;
  communityGrowth: number;
  verifiedApiActivations: number;
  projectSubmissions: number;
  verifiedProjects: number;
  repeatParticipants: number;
  referrals: number;
  projectSubmissionRate: number | null;
  monthly: Array<{
    month: string;
    events: number;
    registrations: number;
    attendance: number;
    verifiedActivations: number;
  }>;
};

export type HubTotals = {
  totalAmbassadors: number;
  activeAmbassadors: number;
  inactiveAmbassadors: number;
  pendingAmbassadors: number;
  suspendedAmbassadors: number;
  archivedAmbassadors: number;
  newlyOnboarded: number;
  events: number;
  registrations: number;
  uniqueRegistrations: number;
  attendance: number;
  attendanceConversion: number | null;
  developersAcquired: number;
  verifiedApiActivations: number;
  projectSubmissions: number;
  verifiedProjects: number;
  verifiedBuilders?: number;
  repeatParticipants: number;
  referrals: number;
};

export type GeoStat = {
  ambassadors: number;
  activeAmbassadors: number;
  events: number;
  registrations: number;
  attendance: number;
  verifiedActivations: number;
  projectSubmissions: number;
};

export type HubGeography = {
  states: Array<
    GeoStat & { stateId: string | null; stateName: string; stateCode: string | null }
  >;
  cities: Array<
    GeoStat & {
      cityId: string | null;
      cityName: string;
      stateId: string | null;
      stateName: string | null;
    }
  >;
  colleges: Array<
    GeoStat & {
      collegeId: string | null;
      collegeName: string;
      cityId: string | null;
      stateId: string | null;
    }
  >;
  unknown: GeoStat;
};

export type HubMetricsResult = {
  ambassadors: AmbassadorMetrics[];
  events: Array<{
    id: string;
    name: string;
    eventType: string;
    startsAt: Date | null;
    status: string;
    stateId: string | null;
    cityId: string | null;
    collegeId: string | null;
    primaryAmbassadorId: string | null;
  }>;
  totals: HubTotals;
  monthly: Array<{
    month: string;
    events: number;
    registrations: number;
    attendance: number;
    verifiedActivations: number;
  }>;
  quarterly: Array<{
    quarter: string;
    events: number;
    registrations: number;
    attendance: number;
    verifiedActivations: number;
  }>;
  geography: HubGeography;
  statusChanges: Array<{ month: string; count: number }>;
  telemetryConnected: boolean;
  periodMonths: number;
};

export type GeographyLookupRows = {
  states: Array<{ id: string; code: string; name: string }>;
  cities: Array<{ id: string; name: string; stateId: string }>;
  colleges: Array<{
    id: string;
    name: string;
    cityId: string | null;
    stateId: string | null;
  }>;
};

/** Builds the id lookup maps used by the metrics geography breakdown. */
export function buildGeographyLookups(rows: GeographyLookupRows): {
  stateById: Map<string, GeographyLookupRows["states"][number]>;
  cityById: Map<string, GeographyLookupRows["cities"][number]>;
  collegeById: Map<string, GeographyLookupRows["colleges"][number]>;
} {
  return {
    stateById: new Map(rows.states.map((row) => [row.id, row])),
    cityById: new Map(rows.cities.map((row) => [row.id, row])),
    collegeById: new Map(rows.colleges.map((row) => [row.id, row])),
  };
}

function emptyGeoStat(): GeoStat {
  return {
    ambassadors: 0,
    activeAmbassadors: 0,
    events: 0,
    registrations: 0,
    attendance: 0,
    verifiedActivations: 0,
    projectSubmissions: 0,
  };
}

export function monthKeysBetween(from: Date, to: Date): string[] {
  const keys: string[] = [];
  const [startYear, startMonth] = monthKeyInIndia(from)
    .split("-")
    .map((part) => Number.parseInt(part, 10));
  const [endYear, endMonth] = monthKeyInIndia(to)
    .split("-")
    .map((part) => Number.parseInt(part, 10));
  let year = startYear;
  let month = startMonth;
  while (
    (year < endYear || (year === endYear && month <= endMonth)) &&
    keys.length < 120
  ) {
    keys.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return keys;
}

function quarterKeysFromMonths(months: string[]): string[] {
  const quarters = new Set<string>();
  for (const month of months) {
    const [year, monthNumber] = month.split("-");
    const quarter = Math.floor((Number.parseInt(monthNumber, 10) - 1) / 3) + 1;
    quarters.add(`${year}-Q${quarter}`);
  }
  return Array.from(quarters).sort();
}

/**
 * Rounds a filter date to the minute so a page render and the API call that
 * follows it share one cache entry. The TTL still bounds staleness.
 */
function cacheDateKey(date: Date | null | undefined): string | null {
  if (!date) return null;
  return new Date(Math.floor(date.getTime() / 60_000) * 60_000).toISOString();
}

/**
 * Cache key for a metrics filter set. Dates are normalised to ISO strings so
 * equivalent Date instances share one cache entry.
 */
function metricsCacheKey(filters: HubFilters): string {
  const blueprint = filters.activationBlueprint;
  return JSON.stringify([
    "hub.metrics",
    filters.organisationId,
    cacheDateKey(filters.from),
    cacheDateKey(filters.to),
    filters.status ?? null,
    filters.stateId ?? null,
    filters.cityId ?? null,
    filters.collegeId ?? null,
    filters.eventType ?? null,
    filters.campaignId ?? null,
    blueprint
      ? [
          blueprint.id,
          blueprint.requiredEvents,
          blueprint.timeWindowDays,
          blueprint.verificationRules.requireVerified,
        ]
      : null,
  ]);
}

/**
 * Loads and aggregates ambassador programme metrics for a filter set.
 * Only approved and completed events count. Verified API activations come
 * exclusively from verified integration or admin events.
 *
 * Results are cached in-process for a short TTL because the overview,
 * leaderboard and geography endpoints compute the same metrics for the same
 * filters. Slow computations are logged as structured warnings.
 */
export async function computeMetricsForRange(
  filters: HubFilters,
): Promise<HubMetricsResult> {
  return cachedAnalytics(
    metricsCacheKey(filters),
    () =>
      withSlowQueryLog(
        "hub.computeMetricsForRange",
        { organisationId: filters.organisationId },
        () => computeMetricsForRangeUncached(filters),
      ),
    undefined,
    filters.organisationId,
  );
}

async function computeMetricsForRangeUncached(
  filters: HubFilters,
): Promise<HubMetricsResult> {
  const db = getDb();
  const organisationId = filters.organisationId;
  // The blueprint is needed for the second batch, not the first, so load it
  // in parallel with the first batch to save a round trip.
  const activationBlueprintPromise = filters.activationBlueprint
    ? Promise.resolve(filters.activationBlueprint)
    : getActiveActivationDefinition(organisationId);

  const ambassadorConditions = [eq(ambassadors.organisationId, organisationId)];
  if (filters.status) {
    ambassadorConditions.push(eq(ambassadors.status, filters.status));
  }
  if (filters.stateId) {
    ambassadorConditions.push(eq(ambassadors.stateId, filters.stateId));
  }
  if (filters.cityId) {
    ambassadorConditions.push(eq(ambassadors.cityId, filters.cityId));
  }
  if (filters.collegeId) {
    ambassadorConditions.push(eq(ambassadors.collegeId, filters.collegeId));
  }

  const eventConditions = [
    eq(events.organisationId, organisationId),
    inArray(events.status, ["approved", "completed"]),
  ];
  if (filters.from) eventConditions.push(gte(events.startsAt, filters.from));
  if (filters.to) eventConditions.push(lte(events.startsAt, filters.to));
  if (filters.eventType) {
    eventConditions.push(eq(events.eventType, filters.eventType));
  }
  if (filters.campaignId) {
    eventConditions.push(eq(events.campaignId, filters.campaignId));
  }
  if (filters.stateId) eventConditions.push(eq(events.stateId, filters.stateId));
  if (filters.cityId) eventConditions.push(eq(events.cityId, filters.cityId));
  if (filters.collegeId) {
    eventConditions.push(eq(events.collegeId, filters.collegeId));
  }

  const [
    ambassadorRows,
    eventRows,
    geographyResult,
    telemetryRow,
    activationBlueprint,
  ] = await Promise.all([
      db
        .select({
          id: ambassadors.id,
          displayName: ambassadors.displayName,
          status: ambassadors.status,
          joinDate: ambassadors.joinDate,
          stateId: ambassadors.stateId,
          stateName: states.name,
          stateCode: states.code,
          cityId: ambassadors.cityId,
          cityName: cities.name,
          collegeId: ambassadors.collegeId,
          collegeName: colleges.name,
        })
        .from(ambassadors)
        .leftJoin(states, eq(ambassadors.stateId, states.id))
        .leftJoin(cities, eq(ambassadors.cityId, cities.id))
        .leftJoin(colleges, eq(ambassadors.collegeId, colleges.id))
        .where(and(...ambassadorConditions)),
      db
        .select({
          id: events.id,
          name: events.name,
          eventType: events.eventType,
          startsAt: events.startsAt,
          endsAt: events.endsAt,
          status: events.status,
          stateId: events.stateId,
          cityId: events.cityId,
          collegeId: events.collegeId,
        })
        .from(events)
        .where(and(...eventConditions)),
      // One round trip for the reference geography instead of three.
      db.execute<{
        states: Array<{ id: string; code: string; name: string }>;
        cities: Array<{ id: string; name: string; stateId: string }>;
        colleges: Array<{
          id: string;
          name: string;
          cityId: string | null;
          stateId: string | null;
        }>;
      }>(sql`
        select
          (select coalesce(json_agg(json_build_object('id', id, 'code', code, 'name', name)), '[]'::json) from states_or_uts) as states,
          (select coalesce(json_agg(json_build_object('id', id, 'name', name, 'stateId', state_id)), '[]'::json) from cities) as cities,
          (select coalesce(json_agg(json_build_object('id', id, 'name', name, 'cityId', city_id, 'stateId', state_id)), '[]'::json) from colleges) as colleges
      `),
      db
        .select({ id: canonicalEvents.id })
        .from(canonicalEvents)
        .where(
          and(
            eq(canonicalEvents.organisationId, organisationId),
            inArray(canonicalEvents.verificationStatus, [
              "integration_verified",
              "admin_verified",
            ]),
            inArray(canonicalEvents.sourceType, ["integration", "admin"]),
          ),
        )
        .limit(1),
      activationBlueprintPromise,
    ]);

  const geographyRow = geographyResult.rows[0];
  const stateRows = geographyRow?.states ?? [];
  const cityRows = geographyRow?.cities ?? [];
  const collegeRows = geographyRow?.colleges ?? [];
  const telemetryConnected = Boolean(telemetryRow);
  const { stateById, cityById, collegeById } = buildGeographyLookups({
    states: stateRows,
    cities: cityRows,
    colleges: collegeRows,
  });
  const ambassadorById = new Map(
    ambassadorRows.map((row) => [row.id, row]),
  );

  const eventIds = eventRows.map((event) => event.id);
  const primaryOrganiserRows =
    eventIds.length > 0
      ? await db
          .select({
            eventId: eventOrganisers.eventId,
            ambassadorId: eventOrganisers.ambassadorId,
          })
          .from(eventOrganisers)
          .where(
            and(
              eq(eventOrganisers.organisationId, organisationId),
              eq(eventOrganisers.organiserRole, "primary"),
              inArray(eventOrganisers.eventId, eventIds),
              isNotNull(eventOrganisers.ambassadorId),
            ),
          )
      : [];
  const primaryAmbassadorByEvent = new Map<string, string>();
  for (const row of primaryOrganiserRows) {
    if (row.ambassadorId && ambassadorById.has(row.ambassadorId)) {
      primaryAmbassadorByEvent.set(row.eventId, row.ambassadorId);
    }
  }
  const attributedEvents = eventRows.filter((event) =>
    primaryAmbassadorByEvent.has(event.id),
  );
  const attributedEventIds = attributedEvents.map((event) => event.id);
  const eventById = new Map(attributedEvents.map((event) => [event.id, event]));

  const [
    registrationRows,
    publicRegistrationRows,
    attendanceRows,
    reportRows,
    activationRows,
    firstTouchRows,
    projectRows,
    verifiedBuilderRows,
    referralRows,
    statusHistoryRows,
  ] = await Promise.all([
    attributedEventIds.length > 0
      ? db
          .select({
            eventId: registrations.eventId,
            participantId: registrations.participantId,
          })
          .from(registrations)
          .where(
            and(
              eq(registrations.organisationId, organisationId),
              inArray(registrations.eventId, attributedEventIds),
            ),
          )
      : [],
    db
      .select({
        eventRecordId: canonicalEvents.eventRecordId,
        ambassadorId: canonicalEvents.ambassadorId,
        participantId: canonicalEvents.participantId,
        occurredAt: canonicalEvents.occurredAt,
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, organisationId),
          eq(canonicalEvents.eventName, "registration_completed"),
          isNotNull(canonicalEvents.participantId),
          ne(canonicalEvents.sourceType, "simulated"),
          ne(canonicalEvents.verificationStatus, "simulated"),
          ...(filters.campaignId
            ? [eq(canonicalEvents.campaignId, filters.campaignId)]
            : []),
          ...(filters.from
            ? [gte(canonicalEvents.occurredAt, filters.from)]
            : []),
          ...(filters.to
            ? [lte(canonicalEvents.occurredAt, filters.to)]
            : []),
        ),
      ),
    attributedEventIds.length > 0
      ? db
          .select({
            eventId: eventAttendance.eventId,
            participantId: eventAttendance.participantId,
          })
          .from(eventAttendance)
          .where(
            and(
              eq(eventAttendance.organisationId, organisationId),
              inArray(eventAttendance.eventId, attributedEventIds),
            ),
          )
      : [],
    attributedEventIds.length > 0
      ? db
          .select({
            eventId: eventReports.eventId,
            createdAt: eventReports.createdAt,
            reviewedAt: eventReports.reviewedAt,
          })
          .from(eventReports)
          .where(
            and(
              eq(eventReports.organisationId, organisationId),
              inArray(eventReports.eventId, attributedEventIds),
              eq(eventReports.status, "approved"),
            ),
          )
      : [],
    activationBlueprint.requiredEvents.length > 0
      ? db
          .select({
            eventRecordId: canonicalEvents.eventRecordId,
            ambassadorId: canonicalEvents.ambassadorId,
            participantId: canonicalEvents.participantId,
            eventName: canonicalEvents.eventName,
            sourceType: canonicalEvents.sourceType,
            verificationStatus: canonicalEvents.verificationStatus,
            occurredAt: canonicalEvents.occurredAt,
          })
          .from(canonicalEvents)
          .where(
            and(
              eq(canonicalEvents.organisationId, organisationId),
              inArray(
                canonicalEvents.eventName,
                activationBlueprint.requiredEvents,
              ),
              ...(activationBlueprint.verificationRules.requireVerified
                ? [
                    inArray(canonicalEvents.verificationStatus, [
                      "integration_verified",
                      "admin_verified",
                    ]),
                    inArray(canonicalEvents.sourceType, [
                      "integration",
                      "admin",
                    ]),
                  ]
                : []),
              ...(filters.from
                ? [gte(canonicalEvents.occurredAt, filters.from)]
                : []),
              ...(filters.to
                ? [lte(canonicalEvents.occurredAt, filters.to)]
                : []),
            ),
          )
      : [],
    db
      .select({
        participantId: canonicalEvents.participantId,
        firstTouchAt: sql<Date>`min(${canonicalEvents.occurredAt})`.mapWith(
          (value) => new Date(value),
        ),
      })
      .from(canonicalEvents)
      .where(
        and(
          eq(canonicalEvents.organisationId, organisationId),
          isNotNull(canonicalEvents.participantId),
        ),
      )
      .groupBy(canonicalEvents.participantId),
    db
      .select({
        eventId: projectSubmissions.eventId,
        status: projectSubmissions.status,
        count: sql<number>`count(*)::int`,
      })
      .from(projectSubmissions)
      .where(
        and(
          eq(projectSubmissions.organisationId, organisationId),
          ...(filters.campaignId
            ? [eq(projectSubmissions.campaignId, filters.campaignId)]
            : []),
        ),
      )
      .groupBy(projectSubmissions.eventId, projectSubmissions.status),
    db
      .select({
        count: sql<number>`count(distinct ${projectSubmissions.participantId})::int`,
      })
      .from(projectSubmissions)
      .where(
        and(
          eq(projectSubmissions.organisationId, organisationId),
          eq(projectSubmissions.status, "approved"),
          ...(filters.campaignId
            ? [eq(projectSubmissions.campaignId, filters.campaignId)]
            : []),
        ),
      ),
    db
      .select({
        referrerAmbassadorId: referralRelationships.referrerAmbassadorId,
        count: sql<number>`count(*)::int`,
      })
      .from(referralRelationships)
      .where(
        and(
          eq(referralRelationships.organisationId, organisationId),
          isNotNull(referralRelationships.referrerAmbassadorId),
          ...(filters.from
            ? [gte(referralRelationships.createdAt, filters.from)]
            : []),
          ...(filters.to
            ? [lte(referralRelationships.createdAt, filters.to)]
            : []),
        ),
      )
      .groupBy(referralRelationships.referrerAmbassadorId),
    db
      .select({
        month: sql<string>`to_char(${ambassadorStatusHistory.createdAt} AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM')`,
        count: sql<number>`count(*)::int`,
      })
      .from(ambassadorStatusHistory)
      .where(
        and(
          eq(ambassadorStatusHistory.organisationId, organisationId),
          ...(filters.from
            ? [gte(ambassadorStatusHistory.createdAt, filters.from)]
            : []),
          ...(filters.to
            ? [lte(ambassadorStatusHistory.createdAt, filters.to)]
            : []),
        ),
      )
      .groupBy(
        sql`to_char(${ambassadorStatusHistory.createdAt} AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM')`,
      )
      .orderBy(
        sql`to_char(${ambassadorStatusHistory.createdAt} AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM')`,
      ),
  ]);

  const reportByEvent = new Map(
    reportRows.map((row) => [row.eventId, row]),
  );

  type Acc = {
    events: number;
    activeMonths: Set<string>;
    onTimeReports: number;
    registrations: number;
    registrationParticipants: Set<string>;
    attendance: number;
    attendanceParticipants: Set<string>;
    attendanceEventsByParticipant: Map<string, Set<string>>;
    verifiedActivationParticipants: Set<string>;
    projectSubmissions: number;
    verifiedProjects: number;
    referrals: number;
    monthly: Map<
      string,
      {
        events: number;
        registrations: number;
        attendance: number;
        verifiedActivations: number;
      }
    >;
  };

  const accByAmbassador = new Map<string, Acc>();
  for (const ambassador of ambassadorRows) {
    accByAmbassador.set(ambassador.id, {
      events: 0,
      activeMonths: new Set(),
      onTimeReports: 0,
      registrations: 0,
      registrationParticipants: new Set(),
      attendance: 0,
      attendanceParticipants: new Set(),
      attendanceEventsByParticipant: new Map(),
      verifiedActivationParticipants: new Set(),
      projectSubmissions: 0,
      verifiedProjects: 0,
      referrals: 0,
      monthly: new Map(),
    });
  }

  const ensureMonthly = (acc: Acc, month: string) => {
    let bucket = acc.monthly.get(month);
    if (!bucket) {
      bucket = {
        events: 0,
        registrations: 0,
        attendance: 0,
        verifiedActivations: 0,
      };
      acc.monthly.set(month, bucket);
    }
    return bucket;
  };

  const eventStats = new Map<
    string,
    {
      registrations: number;
      attendance: number;
      verifiedActivations: Set<string>;
      projectSubmissions: number;
    }
  >();
  const ensureEventStats = (eventId: string) => {
    let stats = eventStats.get(eventId);
    if (!stats) {
      stats = {
        registrations: 0,
        attendance: 0,
        verifiedActivations: new Set(),
        projectSubmissions: 0,
      };
      eventStats.set(eventId, stats);
    }
    return stats;
  };

  for (const event of attributedEvents) {
    const ambassadorId = primaryAmbassadorByEvent.get(event.id);
    if (!ambassadorId) continue;
    const acc = accByAmbassador.get(ambassadorId);
    if (!acc) continue;
    acc.events += 1;
    if (event.startsAt) {
      const month = monthKeyInIndia(event.startsAt);
      acc.activeMonths.add(month);
      ensureMonthly(acc, month).events += 1;
    }
    const report = reportByEvent.get(event.id);
    if (report) {
      const deadline = event.endsAt
        ? new Date(event.endsAt.getTime() + 7 * 86_400_000)
        : event.startsAt
          ? new Date(event.startsAt.getTime() + 7 * 86_400_000)
          : null;
      if (!deadline || report.createdAt <= deadline) {
        acc.onTimeReports += 1;
      }
    }
  }

  for (const row of registrationRows) {
    if (!row.eventId) continue;
    const ambassadorId = primaryAmbassadorByEvent.get(row.eventId);
    if (!ambassadorId) continue;
    const acc = accByAmbassador.get(ambassadorId);
    if (!acc) continue;
    acc.registrations += 1;
    acc.registrationParticipants.add(row.participantId);
    ensureEventStats(row.eventId).registrations += 1;
    const event = eventById.get(row.eventId);
    if (event?.startsAt) {
      ensureMonthly(acc, monthKeyInIndia(event.startsAt)).registrations += 1;
    }
  }

  // Public campaign registrations arrive as registration_completed canonical
  // events rather than registrations rows. Count them once, skipping any
  // participant already represented by a registrations row.
  const registrationParticipantIds = new Set(
    registrationRows.map((row) => row.participantId),
  );
  const hasEventScopedFilter = Boolean(
    filters.stateId ||
      filters.cityId ||
      filters.collegeId ||
      filters.eventType,
  );
  const scopedPublicRegistrationRows = publicRegistrationRows.filter((row) => {
    if (!row.participantId) return false;
    if (hasEventScopedFilter) {
      return Boolean(row.eventRecordId && eventById.has(row.eventRecordId));
    }
    return true;
  });
  const extraPublicRegistrations = scopedPublicRegistrationRows.filter(
    (row) =>
      row.participantId && !registrationParticipantIds.has(row.participantId),
  );
  for (const row of extraPublicRegistrations) {
    if (!row.participantId) continue;
    let ambassadorId: string | null = null;
    if (row.eventRecordId && primaryAmbassadorByEvent.has(row.eventRecordId)) {
      ambassadorId = primaryAmbassadorByEvent.get(row.eventRecordId) ?? null;
    } else if (row.ambassadorId && accByAmbassador.has(row.ambassadorId)) {
      ambassadorId = row.ambassadorId;
    }
    if (ambassadorId) {
      const acc = accByAmbassador.get(ambassadorId);
      if (acc && !acc.registrationParticipants.has(row.participantId)) {
        acc.registrations += 1;
        acc.registrationParticipants.add(row.participantId);
        ensureMonthly(acc, monthKeyInIndia(row.occurredAt)).registrations += 1;
      }
    }
    if (row.eventRecordId && eventById.has(row.eventRecordId)) {
      ensureEventStats(row.eventRecordId).registrations += 1;
    }
  }

  for (const row of attendanceRows) {
    const ambassadorId = primaryAmbassadorByEvent.get(row.eventId);
    if (!ambassadorId) continue;
    const acc = accByAmbassador.get(ambassadorId);
    if (!acc) continue;
    acc.attendance += 1;
    acc.attendanceParticipants.add(row.participantId);
    const set =
      acc.attendanceEventsByParticipant.get(row.participantId) ?? new Set();
    set.add(row.eventId);
    acc.attendanceEventsByParticipant.set(row.participantId, set);
    ensureEventStats(row.eventId).attendance += 1;
    const event = eventById.get(row.eventId);
    if (event?.startsAt) {
      ensureMonthly(acc, monthKeyInIndia(event.startsAt)).attendance += 1;
    }
  }

  const firstTouchByParticipant = new Map<string, Date>();
  for (const row of firstTouchRows) {
    if (row.participantId) {
      firstTouchByParticipant.set(row.participantId, row.firstTouchAt);
    }
  }
  const activationEventsByParticipant = new Map<string, ActivationEvent[]>();
  for (const row of activationRows) {
    if (!row.participantId) continue;
    const list = activationEventsByParticipant.get(row.participantId) ?? [];
    list.push({
      eventName: row.eventName,
      occurredAt: row.occurredAt,
      sourceType: row.sourceType,
      verificationStatus: row.verificationStatus,
    });
    activationEventsByParticipant.set(row.participantId, list);
  }
  const activationTimeByParticipant = new Map<string, Date>();
  for (const [participantId, events] of activationEventsByParticipant) {
    const activationAt = activationTimeForParticipant({
      events,
      blueprint: activationBlueprint,
      firstTouchAt: firstTouchByParticipant.get(participantId) ?? null,
    });
    if (activationAt) activationTimeByParticipant.set(participantId, activationAt);
  }

  const ambassadorByParticipant = new Map<string, string>();
  const eventByParticipant = new Map<string, string>();
  const rememberParticipant = (
    participantId: string | null,
    ambassadorId: string | null,
    eventId: string | null,
  ) => {
    if (!participantId) return;
    if (ambassadorId && !ambassadorByParticipant.has(participantId)) {
      ambassadorByParticipant.set(participantId, ambassadorId);
    }
    if (eventId && !eventByParticipant.has(participantId)) {
      eventByParticipant.set(participantId, eventId);
    }
  };
  for (const row of registrationRows) {
    rememberParticipant(
      row.participantId,
      row.eventId ? primaryAmbassadorByEvent.get(row.eventId) ?? null : null,
      row.eventId ?? null,
    );
  }
  for (const row of attendanceRows) {
    rememberParticipant(
      row.participantId,
      primaryAmbassadorByEvent.get(row.eventId) ?? null,
      row.eventId,
    );
  }
  for (const row of publicRegistrationRows) {
    rememberParticipant(
      row.participantId,
      row.eventRecordId && primaryAmbassadorByEvent.has(row.eventRecordId)
        ? primaryAmbassadorByEvent.get(row.eventRecordId) ?? null
        : row.ambassadorId && accByAmbassador.has(row.ambassadorId)
          ? row.ambassadorId
          : null,
      row.eventRecordId ?? null,
    );
  }
  for (const row of activationRows) {
    rememberParticipant(
      row.participantId,
      row.eventRecordId && primaryAmbassadorByEvent.has(row.eventRecordId)
        ? primaryAmbassadorByEvent.get(row.eventRecordId) ?? null
        : row.ambassadorId && accByAmbassador.has(row.ambassadorId)
          ? row.ambassadorId
          : null,
      row.eventRecordId ?? null,
    );
  }

  for (const [participantId, activationAt] of activationTimeByParticipant) {
    const ambassadorId = ambassadorByParticipant.get(participantId) ?? null;
    if (!ambassadorId) continue;
    const acc = accByAmbassador.get(ambassadorId);
    if (!acc) continue;
    acc.verifiedActivationParticipants.add(participantId);
    const eventId = eventByParticipant.get(participantId);
    if (eventId) {
      ensureEventStats(eventId).verifiedActivations.add(participantId);
    }
    ensureMonthly(acc, monthKeyInIndia(activationAt)).verifiedActivations += 1;
  }

  for (const row of projectRows) {
    if (!row.eventId) continue;
    const ambassadorId = primaryAmbassadorByEvent.get(row.eventId);
    if (!ambassadorId) continue;
    const acc = accByAmbassador.get(ambassadorId);
    if (!acc) continue;
    acc.projectSubmissions += row.count;
    ensureEventStats(row.eventId).projectSubmissions += row.count;
    if (row.status === "approved") {
      acc.verifiedProjects += row.count;
    }
  }

  for (const row of referralRows) {
    if (!row.referrerAmbassadorId) continue;
    const acc = accByAmbassador.get(row.referrerAmbassadorId);
    if (acc) acc.referrals += row.count;
  }

  const periodMonths =
    filters.from && filters.to
      ? Math.max(1, monthKeysBetween(filters.from, filters.to).length)
      : 12;

  const ambassadorMetrics: AmbassadorMetrics[] = ambassadorRows.map(
    (ambassador) => {
      const acc = accByAmbassador.get(ambassador.id)!;
      const uniqueRegistrations = acc.registrationParticipants.size;
      const attendanceConversion =
        uniqueRegistrations > 0
          ? acc.attendance / uniqueRegistrations
          : null;
      const repeatParticipants = Array.from(
        acc.attendanceEventsByParticipant.values(),
      ).filter((set) => set.size > 1).length;
      const communityGrowth = new Set([
        ...acc.registrationParticipants,
        ...acc.attendanceParticipants,
      ]).size;
      return {
        ambassadorId: ambassador.id,
        displayName: ambassador.displayName,
        status: ambassador.status,
        joinDate: ambassador.joinDate,
        stateId: ambassador.stateId,
        stateName: ambassador.stateName,
        stateCode: ambassador.stateCode,
        cityId: ambassador.cityId,
        cityName: ambassador.cityName,
        collegeId: ambassador.collegeId,
        collegeName: ambassador.collegeName,
        events: acc.events,
        approvedEvents: acc.events,
        activeMonths: acc.activeMonths.size,
        onTimeReports: acc.onTimeReports,
        registrations: acc.registrations,
        uniqueRegistrations,
        attendance: acc.attendance,
        attendanceConversion,
        developersAcquired: acc.registrationParticipants.size,
        communityGrowth,
        verifiedApiActivations: acc.verifiedActivationParticipants.size,
        projectSubmissions: acc.projectSubmissions,
        verifiedProjects: acc.verifiedProjects,
        repeatParticipants,
        referrals: acc.referrals,
        projectSubmissionRate:
          acc.events > 0 ? acc.projectSubmissions / acc.events : null,
        monthly: Array.from(acc.monthly.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, value]) => ({ month, ...value })),
      };
    },
  );

  const totalRegistrations =
    registrationRows.length + extraPublicRegistrations.length;
  const uniqueRegistrationParticipants = new Set([
    ...registrationParticipantIds,
    ...extraPublicRegistrations.map((row) => row.participantId as string),
  ]);
  const attendanceEventsByParticipant = new Map<string, Set<string>>();
  for (const row of attendanceRows) {
    const set =
      attendanceEventsByParticipant.get(row.participantId) ?? new Set();
    set.add(row.eventId);
    attendanceEventsByParticipant.set(row.participantId, set);
  }
  const verifiedActivationParticipants = new Set(
    activationTimeByParticipant.keys(),
  );
  const attributedProjectRows = projectRows.filter(
    (row) => row.eventId && primaryAmbassadorByEvent.has(row.eventId),
  );

  const newlyOnboarded = ambassadorRows.filter((ambassador) => {
    if (!ambassador.joinDate) return false;
    if (filters.from && ambassador.joinDate < filters.from) return false;
    if (filters.to && ambassador.joinDate > filters.to) return false;
    return true;
  }).length;

  const totals: HubTotals = {
    totalAmbassadors: ambassadorRows.length,
    activeAmbassadors: ambassadorRows.filter((a) => a.status === "active")
      .length,
    inactiveAmbassadors: ambassadorRows.filter((a) => a.status === "inactive")
      .length,
    pendingAmbassadors: ambassadorRows.filter((a) => a.status === "pending")
      .length,
    suspendedAmbassadors: ambassadorRows.filter((a) => a.status === "suspended")
      .length,
    archivedAmbassadors: ambassadorRows.filter((a) => a.status === "archived")
      .length,
    newlyOnboarded,
    events: attributedEvents.length,
    registrations: totalRegistrations,
    uniqueRegistrations: uniqueRegistrationParticipants.size,
    attendance: attendanceRows.length,
    attendanceConversion:
      uniqueRegistrationParticipants.size > 0
        ? attendanceRows.length / uniqueRegistrationParticipants.size
        : null,
    developersAcquired: uniqueRegistrationParticipants.size,
    verifiedApiActivations: verifiedActivationParticipants.size,
    projectSubmissions: attributedProjectRows.reduce(
      (sum, row) => sum + row.count,
      0,
    ),
    verifiedProjects: attributedProjectRows
      .filter((row) => row.status === "approved")
      .reduce((sum, row) => sum + row.count, 0),
    verifiedBuilders: Number(verifiedBuilderRows[0]?.count ?? 0),
    repeatParticipants: Array.from(
      attendanceEventsByParticipant.values(),
    ).filter((set) => set.size > 1).length,
    referrals: referralRows
      .filter(
        (row) =>
          row.referrerAmbassadorId &&
          accByAmbassador.has(row.referrerAmbassadorId),
      )
      .reduce((sum, row) => sum + row.count, 0),
  };

  const monthKeys =
    filters.from && filters.to
      ? monthKeysBetween(filters.from, filters.to)
      : Array.from(
          new Set([
            ...attributedEvents
              .map((event) =>
                event.startsAt ? monthKeyInIndia(event.startsAt) : null,
              )
              .filter((key): key is string => key !== null),
            ...extraPublicRegistrations.map((row) =>
              monthKeyInIndia(row.occurredAt),
            ),
          ]),
        ).sort();
  const monthlyMap = new Map(
    monthKeys.map((month) => [
      month,
      { month, events: 0, registrations: 0, attendance: 0, verifiedActivations: 0 },
    ]),
  );
  for (const event of attributedEvents) {
    if (!event.startsAt) continue;
    const bucket = monthlyMap.get(monthKeyInIndia(event.startsAt));
    if (bucket) bucket.events += 1;
  }
  for (const row of registrationRows) {
    if (!row.eventId) continue;
    const event = eventById.get(row.eventId);
    if (!event?.startsAt) continue;
    const bucket = monthlyMap.get(monthKeyInIndia(event.startsAt));
    if (bucket) bucket.registrations += 1;
  }
  for (const row of extraPublicRegistrations) {
    if (!row.participantId) continue;
    const bucket = monthlyMap.get(monthKeyInIndia(row.occurredAt));
    if (bucket) bucket.registrations += 1;
  }
  for (const row of attendanceRows) {
    const event = eventById.get(row.eventId);
    if (!event?.startsAt) continue;
    const bucket = monthlyMap.get(monthKeyInIndia(event.startsAt));
    if (bucket) bucket.attendance += 1;
  }
  for (const activationAt of activationTimeByParticipant.values()) {
    const bucket = monthlyMap.get(monthKeyInIndia(activationAt));
    if (bucket) bucket.verifiedActivations += 1;
  }
  const monthly = Array.from(monthlyMap.values());
  const quarterMap = new Map<
    string,
    { quarter: string; events: number; registrations: number; attendance: number; verifiedActivations: number }
  >();
  for (const quarter of quarterKeysFromMonths(monthKeys)) {
    quarterMap.set(quarter, {
      quarter,
      events: 0,
      registrations: 0,
      attendance: 0,
      verifiedActivations: 0,
    });
  }
  for (const month of monthly) {
    const quarter = quarterKeysFromMonths([month.month])[0];
    const bucket = quarterMap.get(quarter);
    if (!bucket) continue;
    bucket.events += month.events;
    bucket.registrations += month.registrations;
    bucket.attendance += month.attendance;
    bucket.verifiedActivations += month.verifiedActivations;
  }
  const quarterly = Array.from(quarterMap.values());

  const stateStats = new Map<string, GeoStat>();
  const cityStats = new Map<string, GeoStat>();
  const collegeStats = new Map<string, GeoStat>();
  const ensureStat = (map: Map<string, GeoStat>, key: string) => {
    let stat = map.get(key);
    if (!stat) {
      stat = emptyGeoStat();
      map.set(key, stat);
    }
    return stat;
  };
  for (const ambassador of ambassadorRows) {
    const stateKey = ambassador.stateId ?? "unknown";
    const cityKey = ambassador.cityId ?? "unknown";
    const collegeKey = ambassador.collegeId ?? "unknown";
    for (const stat of [
      ensureStat(stateStats, stateKey),
      ensureStat(cityStats, cityKey),
      ensureStat(collegeStats, collegeKey),
    ]) {
      stat.ambassadors += 1;
      if (ambassador.status === "active") stat.activeAmbassadors += 1;
    }
  }
  for (const event of attributedEvents) {
    const ambassadorId = primaryAmbassadorByEvent.get(event.id);
    const ambassador = ambassadorId
      ? ambassadorById.get(ambassadorId)
      : undefined;
    const stateKey = event.stateId ?? ambassador?.stateId ?? "unknown";
    const cityKey = event.cityId ?? ambassador?.cityId ?? "unknown";
    const collegeKey = event.collegeId ?? ambassador?.collegeId ?? "unknown";
    const stats = eventStats.get(event.id);
    for (const stat of [
      ensureStat(stateStats, stateKey),
      ensureStat(cityStats, cityKey),
      ensureStat(collegeStats, collegeKey),
    ]) {
      stat.events += 1;
      stat.registrations += stats?.registrations ?? 0;
      stat.attendance += stats?.attendance ?? 0;
      stat.verifiedActivations += stats?.verifiedActivations.size ?? 0;
      stat.projectSubmissions += stats?.projectSubmissions ?? 0;
    }
  }

  const geography: HubGeography = {
    states: Array.from(stateStats.entries()).map(([key, stat]) => {
      const state = key === "unknown" ? null : stateById.get(key);
      return {
        ...stat,
        stateId: key === "unknown" ? null : key,
        stateName: state?.name ?? "Location not provided",
        stateCode: state?.code ?? null,
      };
    }),
    cities: Array.from(cityStats.entries()).map(([key, stat]) => {
      const city = key === "unknown" ? null : cityById.get(key);
      const state = city ? stateById.get(city.stateId) : null;
      return {
        ...stat,
        cityId: key === "unknown" ? null : key,
        cityName: city?.name ?? "Location not provided",
        stateId: city?.stateId ?? null,
        stateName: state?.name ?? null,
      };
    }),
    colleges: Array.from(collegeStats.entries()).map(([key, stat]) => {
      const college = key === "unknown" ? null : collegeById.get(key);
      return {
        ...stat,
        collegeId: key === "unknown" ? null : key,
        collegeName: college?.name ?? "Location not provided",
        cityId: college?.cityId ?? null,
        stateId: college?.stateId ?? null,
      };
    }),
    unknown: ensureStat(stateStats, "unknown"),
  };

  const statusChanges = statusHistoryRows.map((row) => ({
    month: row.month,
    count: row.count,
  }));

  return {
    ambassadors: ambassadorMetrics,
    events: attributedEvents.map((event) => ({
      ...event,
      primaryAmbassadorId: primaryAmbassadorByEvent.get(event.id) ?? null,
    })),
    totals,
    monthly,
    quarterly,
    geography,
    statusChanges,
    telemetryConnected,
    periodMonths,
  };
}

export type PotentialScoreView = {
  ambassadorId: string;
  score: number;
  evidenceCoverage: number;
  factors: Record<string, ScoreFactorDetail>;
  insufficientFactors: ScoreFactorKey[];
  explanation: string;
  previousScore: number | null;
  risingDelta: number | null;
  rising: boolean;
};

export type ScoreWeights = Record<ScoreFactorKey, number>;

export async function getActiveScoreConfig(
  organisationId: string,
): Promise<{
  id: string | null;
  name: string;
  weights: ScoreWeights;
  rubricVersion: string;
}> {
  const db = getDb();
  const [config] = await db
    .select({
      id: ambassadorScoreConfigs.id,
      name: ambassadorScoreConfigs.name,
      weights: ambassadorScoreConfigs.weights,
      rubricVersion: ambassadorScoreConfigs.rubricVersion,
    })
    .from(ambassadorScoreConfigs)
    .where(
      and(
        eq(ambassadorScoreConfigs.organisationId, organisationId),
        eq(ambassadorScoreConfigs.isActive, true),
      ),
    )
    .orderBy(desc(ambassadorScoreConfigs.createdAt))
    .limit(1);
  if (!config) {
    return {
      id: null,
      name: "Default weights",
      weights: { ...DEFAULT_SCORE_WEIGHTS },
      rubricVersion: SCORE_RUBRIC_VERSION,
    };
  }
  return {
    id: config.id,
    name: config.name,
    weights: normaliseWeights(config.weights as Partial<ScoreWeights>),
    rubricVersion: config.rubricVersion,
  };
}

export async function saveScoreConfig(input: {
  organisationId: string;
  actorUserId: string;
  name?: string;
  weights: Partial<ScoreWeights>;
}): Promise<{ id: string; weights: ScoreWeights }> {
  const db = getDb();
  const weights = normaliseWeights(input.weights);
  const name = input.name?.trim() || "Custom weights";
  return db.transaction(async (tx) => {
    await tx
      .update(ambassadorScoreConfigs)
      .set({ isActive: false })
      .where(
        and(
          eq(ambassadorScoreConfigs.organisationId, input.organisationId),
          eq(ambassadorScoreConfigs.isActive, true),
        ),
      );
    const [config] = await tx
      .insert(ambassadorScoreConfigs)
      .values({
        organisationId: input.organisationId,
        name,
        weights,
        rubricVersion: SCORE_RUBRIC_VERSION,
        isActive: true,
        createdByUserId: input.actorUserId,
      })
      .returning({ id: ambassadorScoreConfigs.id });
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "score.config_updated",
      resourceType: "ambassador_score_config",
      resourceId: config.id,
      metadata: { weights, name },
    });
    return { id: config.id, weights };
  });
}

function buildScoreFactors(
  metrics: AmbassadorMetrics[],
  telemetryConnected: boolean,
  periodMonths: number,
): Map<string, ScoreFactorInput[]> {
  const cohortActivated = metrics.map((item) => item.verifiedApiActivations);
  const cohortProjectRates = metrics
    .map((item) => item.projectSubmissionRate)
    .filter((value): value is number => value !== null);
  const cohortCommunity = metrics.map((item) => item.communityGrowth);
  const cohortRepeat = metrics.map((item) => item.repeatParticipants);
  const cohortReferrals = metrics.map((item) => item.referrals);

  const result = new Map<string, ScoreFactorInput[]>();
  for (const item of metrics) {
    const factors: ScoreFactorInput[] = [];
    const consistency = consistencyScore({
      approvedEvents: item.approvedEvents,
      activeMonths: item.activeMonths,
      onTimeReports: item.onTimeReports,
      periodMonths,
    });
    factors.push({
      key: "event_consistency",
      score: consistency,
      sourceMetric: `${item.approvedEvents} approved events across ${item.activeMonths} active months`,
      explanation:
        "50% active months, 30% cadence and 20% on-time reporting. Volume alone does not score highly.",
    });

    if (
      item.uniqueRegistrations >= MIN_ATTENDANCE_CONVERSION_SAMPLE &&
      item.attendanceConversion !== null
    ) {
      factors.push({
        key: "attendance_conversion",
        score: rateToScore(item.attendanceConversion),
        sourceMetric: `${item.attendance} attended / ${item.uniqueRegistrations} unique registrations`,
        explanation: `Attendance conversion with a minimum sample of ${MIN_ATTENDANCE_CONVERSION_SAMPLE} registrations.`,
      });
    } else {
      factors.push({
        key: "attendance_conversion",
        score: null,
        sourceMetric: `${item.uniqueRegistrations} unique registrations (minimum ${MIN_ATTENDANCE_CONVERSION_SAMPLE})`,
        explanation:
          "Insufficient registration sample for a rate-based factor.",
      });
    }

    if (telemetryConnected) {
      factors.push({
        key: "activated_developers",
        score: percentileRank(item.verifiedApiActivations, cohortActivated),
        sourceMetric: `${item.verifiedApiActivations} verified API activations`,
        explanation:
          "Verified integration or admin activation events only, normalised across the cohort.",
      });
    } else {
      factors.push({
        key: "activated_developers",
        score: null,
        sourceMetric: "Not connected",
        explanation:
          "API telemetry is not connected; verified activations are not observed.",
      });
    }

    if (item.approvedEvents > 0 && item.projectSubmissionRate !== null) {
      factors.push({
        key: "project_submission_rate",
        score: percentileRank(item.projectSubmissionRate, cohortProjectRates),
        sourceMetric: `${item.projectSubmissions} submissions / ${item.approvedEvents} events`,
        explanation:
          "Project submissions per approved event, normalised across the cohort.",
      });
    } else {
      factors.push({
        key: "project_submission_rate",
        score: null,
        sourceMetric: "No approved events",
        explanation: "No approved events in the period to compute a rate.",
      });
    }

    if (cohortCommunity.some((value) => value > 0)) {
      factors.push({
        key: "community_growth",
        score: percentileRank(item.communityGrowth, cohortCommunity),
        sourceMetric: `${item.communityGrowth} participants`,
        explanation:
          "Unique participants registered or attending the ambassador's events, normalised across the cohort.",
      });
    } else {
      factors.push({
        key: "community_growth",
        score: null,
        sourceMetric: "No participant records",
        explanation: "No participant records in the period.",
      });
    }

    if (cohortRepeat.some((value) => value > 0)) {
      factors.push({
        key: "repeat_participants",
        score: percentileRank(item.repeatParticipants, cohortRepeat),
        sourceMetric: `${item.repeatParticipants} repeat participants`,
        explanation:
          "Participants with attendance at more than one event, normalised across the cohort.",
      });
    } else {
      factors.push({
        key: "repeat_participants",
        score: null,
        sourceMetric: "No repeat attendance",
        explanation: "No repeat attendance records in the period.",
      });
    }

    if (cohortReferrals.some((value) => value > 0)) {
      factors.push({
        key: "referral_network_growth",
        score: percentileRank(item.referrals, cohortReferrals),
        sourceMetric: `${item.referrals} explicit referrals`,
        explanation:
          "Explicit referral relationships only, normalised across the cohort.",
      });
    } else {
      factors.push({
        key: "referral_network_growth",
        score: null,
        sourceMetric: "No referral records",
        explanation:
          "Referral tracking has no records in the period; relationships are never inferred.",
      });
    }

    result.set(item.ambassadorId, factors);
  }
  return result;
}

export function computeScoresForMetrics(
  metrics: AmbassadorMetrics[],
  weights: ScoreWeights,
  telemetryConnected: boolean,
  periodMonths: number,
): Map<string, PotentialScoreView> {
  const factorsByAmbassador = buildScoreFactors(
    metrics,
    telemetryConnected,
    periodMonths,
  );
  const result = new Map<string, PotentialScoreView>();
  for (const item of metrics) {
    const factors = factorsByAmbassador.get(item.ambassadorId) ?? [];
    const computed = computePotentialScore({ factors, weights });
    result.set(item.ambassadorId, {
      ambassadorId: item.ambassadorId,
      score: computed.score,
      evidenceCoverage: computed.evidenceCoverage,
      factors: computed.factors,
      insufficientFactors: computed.insufficientFactors,
      explanation: computed.explanation,
      previousScore: null,
      risingDelta: null,
      rising: false,
    });
  }
  return result;
}

function previousPeriod(filters: HubFilters): {
  from: Date;
  to: Date;
} | null {
  if (!filters.from || !filters.to) return null;
  const duration = filters.to.getTime() - filters.from.getTime();
  const previousTo = new Date(filters.from.getTime() - 1);
  const previousFrom = new Date(previousTo.getTime() - duration);
  return { from: previousFrom, to: previousTo };
}

export type HubOverview = {
  metrics: HubMetricsResult;
  scores: PotentialScoreView[];
  scoreConfig: {
    id: string | null;
    name: string;
    weights: ScoreWeights;
    rubricVersion: string;
  };
  topAmbassadors: Array<
    AmbassadorMetrics & { score: number; evidenceCoverage: number }
  >;
  activationBlueprint: ActivationBlueprint;
};

export async function getHubOverview(
  filters: HubFilters,
): Promise<HubOverview> {
  const activationBlueprint =
    filters.activationBlueprint ??
    (await getActiveActivationDefinition(filters.organisationId));
  const [metrics, scoreConfig] = await Promise.all([
    computeMetricsForRange({ ...filters, activationBlueprint }),
    getActiveScoreConfig(filters.organisationId),
  ]);
  const scoreMap = computeScoresForMetrics(
    metrics.ambassadors,
    scoreConfig.weights,
    metrics.telemetryConnected,
    metrics.periodMonths,
  );
  const scores = Array.from(scoreMap.values());
  const topAmbassadors = metrics.ambassadors
    .map((ambassador) => {
      const score = scoreMap.get(ambassador.ambassadorId);
      return {
        ...ambassador,
        score: score?.score ?? 0,
        evidenceCoverage: score?.evidenceCoverage ?? 0,
      };
    })
    .sort((a, b) => b.score - a.score || b.registrations - a.registrations)
    .slice(0, 5);
  return { metrics, scores, scoreConfig, topAmbassadors, activationBlueprint };
}

export type LeaderboardRow = {
  rank: number;
  ambassadorId: string;
  displayName: string;
  cityName: string | null;
  stateName: string | null;
  value: number;
  previousValue: number | null;
  delta: number | null;
  sampleSize: number | null;
  provenance: "verified" | "observed" | "derived" | "not_connected";
};

export type Leaderboard = {
  key: string;
  title: string;
  description: string;
  unit: "count" | "percent" | "score";
  available: boolean;
  unavailableReason?: string;
  minSample?: number;
  rows: LeaderboardRow[];
};

function rankRows(
  rows: Array<Omit<LeaderboardRow, "rank">>,
): LeaderboardRow[] {
  const sorted = [...rows].sort(
    (a, b) => b.value - a.value || a.displayName.localeCompare(b.displayName),
  );
  let lastValue: number | null = null;
  let lastRank = 0;
  return sorted.map((row, index) => {
    const rank =
      lastValue !== null && row.value === lastValue ? lastRank : index + 1;
    lastValue = row.value;
    lastRank = rank;
    return { ...row, rank };
  });
}

export async function getLeaderboards(filters: HubFilters): Promise<{
  leaderboards: Leaderboard[];
  scoreConfig: {
    id: string | null;
    name: string;
    weights: ScoreWeights;
    rubricVersion: string;
  };
  telemetryConnected: boolean;
}> {
  const [current, scoreConfig] = await Promise.all([
    computeMetricsForRange(filters),
    getActiveScoreConfig(filters.organisationId),
  ]);
  const previousRange = previousPeriod(filters);
  const previous = previousRange
    ? await computeMetricsForRange({
        ...filters,
        from: previousRange.from,
        to: previousRange.to,
      })
    : null;

  const currentScores = computeScoresForMetrics(
    current.ambassadors,
    scoreConfig.weights,
    current.telemetryConnected,
    current.periodMonths,
  );
  const previousScores = previous
    ? computeScoresForMetrics(
        previous.ambassadors,
        scoreConfig.weights,
        previous.telemetryConnected,
        previous.periodMonths,
      )
    : new Map<string, PotentialScoreView>();
  const previousByAmbassador = new Map(
    (previous?.ambassadors ?? []).map((item) => [item.ambassadorId, item]),
  );

  const baseRows = current.ambassadors.map((item) => {
    const prev = previousByAmbassador.get(item.ambassadorId);
    const score = currentScores.get(item.ambassadorId);
    const prevScore = previousScores.get(item.ambassadorId);
    return { item, prev, score, prevScore };
  });

  const buildCountBoard = (input: {
    key: string;
    title: string;
    description: string;
    value: (item: AmbassadorMetrics) => number;
    previousValue?: (item: AmbassadorMetrics) => number;
    provenance: LeaderboardRow["provenance"];
    unit?: Leaderboard["unit"];
    available?: boolean;
    unavailableReason?: string;
  }): Leaderboard => {
    if (input.available === false) {
      return {
        key: input.key,
        title: input.title,
        description: input.description,
        unit: input.unit ?? "count",
        available: false,
        unavailableReason: input.unavailableReason,
        rows: [],
      };
    }
    const rows = baseRows.map(({ item, prev }) => {
      const value = input.value(item);
      const previousValue = prev
        ? (input.previousValue ?? input.value)(prev)
        : null;
      return {
        ambassadorId: item.ambassadorId,
        displayName: item.displayName,
        cityName: item.cityName,
        stateName: item.stateName,
        value,
        previousValue,
        delta: previousValue !== null ? value - previousValue : null,
        sampleSize: null,
        provenance: input.provenance,
      };
    });
    return {
      key: input.key,
      title: input.title,
      description: input.description,
      unit: input.unit ?? "count",
      available: true,
      rows: rankRows(rows),
    };
  };

  const attendanceConversionRows = baseRows
    .filter(
      ({ item }) =>
        item.uniqueRegistrations >= MIN_ATTENDANCE_CONVERSION_SAMPLE &&
        item.attendanceConversion !== null,
    )
    .map(({ item, prev }) => {
      const value = (item.attendanceConversion ?? 0) * 100;
      const previousValue =
        prev &&
        prev.uniqueRegistrations >= MIN_ATTENDANCE_CONVERSION_SAMPLE &&
        prev.attendanceConversion !== null
          ? prev.attendanceConversion * 100
          : null;
      return {
        ambassadorId: item.ambassadorId,
        displayName: item.displayName,
        cityName: item.cityName,
        stateName: item.stateName,
        value: Number(value.toFixed(1)),
        previousValue:
          previousValue !== null ? Number(previousValue.toFixed(1)) : null,
        delta:
          previousValue !== null
            ? Number((value - previousValue).toFixed(1))
            : null,
        sampleSize: item.uniqueRegistrations,
        provenance: "observed" as const,
      };
    });

  const consistencyRows = baseRows.map(({ item, prev }) => {
    const value = consistencyScore({
      approvedEvents: item.approvedEvents,
      activeMonths: item.activeMonths,
      onTimeReports: item.onTimeReports,
      periodMonths: current.periodMonths,
    });
    const previousValue = prev
      ? consistencyScore({
          approvedEvents: prev.approvedEvents,
          activeMonths: prev.activeMonths,
          onTimeReports: prev.onTimeReports,
          periodMonths: previous?.periodMonths ?? current.periodMonths,
        })
      : null;
    return {
      ambassadorId: item.ambassadorId,
      displayName: item.displayName,
      cityName: item.cityName,
      stateName: item.stateName,
      value: Number(value.toFixed(1)),
      previousValue:
        previousValue !== null ? Number(previousValue.toFixed(1)) : null,
      delta:
        previousValue !== null
          ? Number((value - previousValue).toFixed(1))
          : null,
      sampleSize: item.approvedEvents,
      provenance: "derived" as const,
    };
  });

  const potentialRows = baseRows.map(({ item, score, prevScore }) => {
    const value = score?.score ?? 0;
    const previousValue = prevScore?.score ?? null;
    const rising = computeRisingPotential(value, previousValue);
    return {
      ambassadorId: item.ambassadorId,
      displayName: item.displayName,
      cityName: item.cityName,
      stateName: item.stateName,
      value,
      previousValue,
      delta: rising.delta,
      sampleSize: null,
      provenance: "derived" as const,
    };
  });

  const risingRows = baseRows
    .map(({ item, score, prevScore }) => {
      if (!score || !prevScore) return null;
      const rising = computeRisingPotential(score.score, prevScore.score);
      return {
        ambassadorId: item.ambassadorId,
        displayName: item.displayName,
        cityName: item.cityName,
        stateName: item.stateName,
        value: rising.delta ?? 0,
        previousValue: prevScore.score,
        delta: rising.delta,
        sampleSize: null,
        provenance: "derived" as const,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  const referralAvailable = current.totals.referrals > 0;

  const leaderboards: Leaderboard[] = [
    buildCountBoard({
      key: "registrations",
      title: "Top ambassador by registrations",
      description: "Deduplicated registrations attributed to the ambassador's approved events.",
      value: (item) => item.registrations,
      provenance: "observed",
    }),
    buildCountBoard({
      key: "attendance",
      title: "Top ambassador by actual attendance",
      description: "Deduplicated check-ins, tracked separately from registrations.",
      value: (item) => item.attendance,
      provenance: "observed",
    }),
    {
      key: "attendance_conversion",
      title: "Top ambassador by attendance conversion",
      description: `Actual attendance divided by unique registrations. Minimum sample: ${MIN_ATTENDANCE_CONVERSION_SAMPLE} unique registrations.`,
      unit: "percent",
      available: attendanceConversionRows.length > 0,
      unavailableReason:
        attendanceConversionRows.length === 0
          ? `No ambassador has at least ${MIN_ATTENDANCE_CONVERSION_SAMPLE} unique registrations in this period.`
          : undefined,
      minSample: MIN_ATTENDANCE_CONVERSION_SAMPLE,
      rows: rankRows(attendanceConversionRows),
    },
    buildCountBoard({
      key: "developers_acquired",
      title: "Top ambassador by developers acquired",
      description: "Unique developers registered for the ambassador's approved events.",
      value: (item) => item.developersAcquired,
      provenance: "observed",
    }),
    buildCountBoard({
      key: "verified_api_activations",
      title: "Top ambassador by verified API activations",
      description:
        "Unique developers with verified integration or admin activation events. Never counted from registrations, keys or clicks.",
      value: (item) => item.verifiedApiActivations,
      provenance: "verified",
      available: current.telemetryConnected,
      unavailableReason:
        "API telemetry is not connected. Verified activations are not observed, not zero.",
    }),
    buildCountBoard({
      key: "project_submissions",
      title: "Top ambassador by project submissions",
      description: "Distinct project submissions linked to the ambassador's events.",
      value: (item) => item.projectSubmissions,
      provenance: "observed",
    }),
    buildCountBoard({
      key: "verified_projects",
      title: "Top ambassador by verified projects",
      description: "Project submissions approved through human review.",
      value: (item) => item.verifiedProjects,
      provenance: "verified",
    }),
    buildCountBoard({
      key: "repeat_participants",
      title: "Top ambassador by repeat participants",
      description: "Participants with attendance at more than one event in the period.",
      value: (item) => item.repeatParticipants,
      provenance: "observed",
    }),
    {
      key: "event_consistency",
      title: "Top ambassador by event consistency",
      description:
        "50% active months, 30% cadence and 20% on-time reporting. Does not reward volume alone.",
      unit: "score",
      available: true,
      rows: rankRows(consistencyRows),
    },
    buildCountBoard({
      key: "referral_growth",
      title: "Top ambassador by referral network growth",
      description:
        "Explicit referral relationships only. Relationships are never inferred from names, colleges or email similarity.",
      value: (item) => item.referrals,
      provenance: "observed",
      available: referralAvailable,
      unavailableReason:
        "No explicit referral records in this period. Referrals are never inferred.",
    }),
    {
      key: "potential_score",
      title: "Top ambassador by potential score",
      description:
        "Transparent 0-100 decision-support score with configurable weights and insufficient-data handling.",
      unit: "score",
      available: true,
      rows: rankRows(potentialRows),
    },
    {
      key: "rising_ambassador",
      title: "Rising ambassador",
      description:
        "Highest improvement in potential score over the previous comparable period.",
      unit: "score",
      available: risingRows.length > 0,
      unavailableReason:
        risingRows.length === 0
          ? "Select a date range to compare with the previous comparable period."
          : undefined,
      rows: rankRows(risingRows),
    },
  ];

  return {
    leaderboards,
    scoreConfig,
    telemetryConnected: current.telemetryConnected,
  };
}

export async function storeScoreSnapshots(input: {
  organisationId: string;
  actorUserId: string | null;
  from?: Date | null;
  to?: Date | null;
  trigger?: "manual" | "cron";
}): Promise<{ stored: number }> {
  const db = getDb();
  const [metrics, scoreConfig] = await Promise.all([
    computeMetricsForRange({
      organisationId: input.organisationId,
      from: input.from ?? null,
      to: input.to ?? null,
    }),
    getActiveScoreConfig(input.organisationId),
  ]);
  const scores = computeScoresForMetrics(
    metrics.ambassadors,
    scoreConfig.weights,
    metrics.telemetryConnected,
    metrics.periodMonths,
  );
  const computedAt = new Date();
  const snapshotRows = Array.from(scores.values()).map((score) => ({
    organisationId: input.organisationId,
    ambassadorId: score.ambassadorId,
    configId: scoreConfig.id,
    score: String(score.score),
    factors: score.factors,
    evidenceCoverage: String(score.evidenceCoverage),
    insufficientFactors: score.insufficientFactors,
    computedAt,
  }));
  if (snapshotRows.length > 0) {
    await db.insert(ambassadorScoreSnapshots).values(snapshotRows);
  }
  const stored = snapshotRows.length;
  await db.insert(auditLogs).values({
    organisationId: input.organisationId,
    actorUserId: input.actorUserId,
    action: "score.snapshots_stored",
    resourceType: "ambassador_score_snapshot",
    resourceId: null,
    metadata: {
      stored,
      rubricVersion: scoreConfig.rubricVersion,
      trigger: input.trigger ?? "manual",
    },
  });
  return { stored };
}

export type AmbassadorPerformance = {
  ambassador: AmbassadorMetrics;
  score: PotentialScoreView;
  scoreConfig: {
    id: string | null;
    name: string;
    weights: ScoreWeights;
    rubricVersion: string;
  };
  events: Array<{
    id: string;
    name: string;
    eventType: string;
    status: string;
    startsAt: Date | null;
    cityName: string | null;
    stateName: string | null;
  }>;
  statusHistory: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    createdAt: Date;
  }>;
  telemetryConnected: boolean;
};

export async function getAmbassadorPerformance(input: {
  organisationId: string;
  ambassadorId: string;
  from?: Date | null;
  to?: Date | null;
}): Promise<AmbassadorPerformance | null> {
  const db = getDb();
  const [metrics, scoreConfig] = await Promise.all([
    computeMetricsForRange({
      organisationId: input.organisationId,
      from: input.from ?? null,
      to: input.to ?? null,
    }),
    getActiveScoreConfig(input.organisationId),
  ]);
  const ambassador = metrics.ambassadors.find(
    (item) => item.ambassadorId === input.ambassadorId,
  );
  if (!ambassador) return null;
  const scores = computeScoresForMetrics(
    metrics.ambassadors,
    scoreConfig.weights,
    metrics.telemetryConnected,
    metrics.periodMonths,
  );
  const score = scores.get(input.ambassadorId);
  if (!score) return null;

  const [eventRows, statusRows] = await Promise.all([
    db
      .select({
        id: events.id,
        name: events.name,
        eventType: events.eventType,
        status: events.status,
        startsAt: events.startsAt,
        cityName: cities.name,
        stateName: states.name,
      })
      .from(events)
      .innerJoin(
        eventOrganisers,
        and(
          eq(eventOrganisers.eventId, events.id),
          eq(eventOrganisers.organiserRole, "primary"),
        ),
      )
      .leftJoin(cities, eq(events.cityId, cities.id))
      .leftJoin(states, eq(events.stateId, states.id))
      .where(
        and(
          eq(events.organisationId, input.organisationId),
          eq(eventOrganisers.ambassadorId, input.ambassadorId),
        ),
      )
      .orderBy(desc(events.startsAt))
      .limit(50),
    db
      .select({
        id: ambassadorStatusHistory.id,
        fromStatus: ambassadorStatusHistory.fromStatus,
        toStatus: ambassadorStatusHistory.toStatus,
        reason: ambassadorStatusHistory.reason,
        createdAt: ambassadorStatusHistory.createdAt,
      })
      .from(ambassadorStatusHistory)
      .where(
        and(
          eq(ambassadorStatusHistory.organisationId, input.organisationId),
          eq(ambassadorStatusHistory.ambassadorId, input.ambassadorId),
        ),
      )
      .orderBy(desc(ambassadorStatusHistory.createdAt))
      .limit(50),
  ]);

  return {
    ambassador,
    score,
    scoreConfig,
    events: eventRows,
    statusHistory: statusRows,
    telemetryConnected: metrics.telemetryConnected,
  };
}

export async function getGeographyExplorer(filters: HubFilters): Promise<{
  metrics: HubMetricsResult;
  ambassadors: AmbassadorMetrics[];
}> {
  const metrics = await computeMetricsForRange(filters);
  return { metrics, ambassadors: metrics.ambassadors };
}

export async function listAmbassadorStatusHistoryForOrg(
  organisationId: string,
  limit = 20,
): Promise<
  Array<{
    id: string;
    ambassadorId: string;
    displayName: string | null;
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    createdAt: Date;
  }>
> {
  const db = getDb();
  return db
    .select({
      id: ambassadorStatusHistory.id,
      ambassadorId: ambassadorStatusHistory.ambassadorId,
      displayName: ambassadors.displayName,
      fromStatus: ambassadorStatusHistory.fromStatus,
      toStatus: ambassadorStatusHistory.toStatus,
      reason: ambassadorStatusHistory.reason,
      createdAt: ambassadorStatusHistory.createdAt,
    })
    .from(ambassadorStatusHistory)
    .leftJoin(ambassadors, eq(ambassadorStatusHistory.ambassadorId, ambassadors.id))
    .where(eq(ambassadorStatusHistory.organisationId, organisationId))
    .orderBy(desc(ambassadorStatusHistory.createdAt))
    .limit(limit);
}

export async function countVerifiedActivationEvents(
  organisationId: string,
): Promise<number> {
  const db = getDb();
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(canonicalEvents)
    .where(
      and(
        eq(canonicalEvents.organisationId, organisationId),
        eq(canonicalEvents.eventName, "first_api_call_succeeded"),
        inArray(canonicalEvents.verificationStatus, [
          "integration_verified",
          "admin_verified",
        ]),
        inArray(canonicalEvents.sourceType, ["integration", "admin"]),
      ),
    );
  return row?.total ?? 0;
}

export type RetentionCohort = {
  windowDays: number;
  cohortSize: number;
  retained: number;
  retentionRate: number | null;
  incomplete: number;
};

/**
 * Retention cohorts based on verified API activation and subsequent
 * verified API usage. Incomplete observation windows are counted
 * separately and never treated as inactivity. When no verified telemetry
 * exists, connected=false is returned instead of zeros.
 */
export async function getRetentionCohorts(input: {
  organisationId: string;
  from?: Date | null;
  to?: Date | null;
  activationBlueprint?: ActivationBlueprint;
}): Promise<{ connected: boolean; cohorts: RetentionCohort[] }> {
  const blueprint = input.activationBlueprint;
  const key = JSON.stringify([
    "hub.retention",
    input.organisationId,
    cacheDateKey(input.from),
    cacheDateKey(input.to),
    blueprint
      ? [
          blueprint.id,
          blueprint.requiredEvents,
          blueprint.timeWindowDays,
          blueprint.retentionCriteria.windowDays,
          blueprint.retentionCriteria.activityEvents,
          blueprint.verificationRules.requireVerified,
        ]
      : null,
  ]);
  return cachedAnalytics(
    key,
    () => getRetentionCohortsUncached(input),
    undefined,
    input.organisationId,
  );
}

async function getRetentionCohortsUncached(input: {
  organisationId: string;
  from?: Date | null;
  to?: Date | null;
  activationBlueprint?: ActivationBlueprint;
}): Promise<{ connected: boolean; cohorts: RetentionCohort[] }> {
  const db = getDb();
  const blueprint =
    input.activationBlueprint ??
    (await getActiveActivationDefinition(input.organisationId));
  const verifiedConditions = [
    eq(canonicalEvents.organisationId, input.organisationId),
    ...(blueprint.verificationRules.requireVerified
      ? [
          inArray(canonicalEvents.verificationStatus, [
            "integration_verified",
            "admin_verified",
          ]),
          inArray(canonicalEvents.sourceType, ["integration", "admin"]),
        ]
      : []),
    isNotNull(canonicalEvents.participantId),
  ];
  const requiredEvents = blueprint.requiredEvents;
  const activityEvents = blueprint.retentionCriteria.activityEvents;
  const [activationRows, activityRows, firstTouchRows] = await withSlowQueryLog(
    "hub.getRetentionCohorts",
    { organisationId: input.organisationId },
    () =>
      Promise.all([
        requiredEvents.length > 0
          ? db
              .select({
                participantId: canonicalEvents.participantId,
                eventName: canonicalEvents.eventName,
                occurredAt: canonicalEvents.occurredAt,
                sourceType: canonicalEvents.sourceType,
                verificationStatus: canonicalEvents.verificationStatus,
              })
              .from(canonicalEvents)
              .where(
                and(
                  ...verifiedConditions,
                  inArray(canonicalEvents.eventName, requiredEvents),
                  ...(input.from
                    ? [gte(canonicalEvents.occurredAt, input.from)]
                    : []),
                  ...(input.to
                    ? [lte(canonicalEvents.occurredAt, input.to)]
                    : []),
                ),
              )
          : [],
        db
          .select({
            participantId: canonicalEvents.participantId,
            lastActivityAt: sql<Date>`max(${canonicalEvents.occurredAt})`.mapWith(
              (value) => new Date(value),
            ),
          })
          .from(canonicalEvents)
          .where(
            and(
              ...verifiedConditions,
              inArray(canonicalEvents.eventName, activityEvents),
            ),
          )
          .groupBy(canonicalEvents.participantId),
        db
          .select({
            participantId: canonicalEvents.participantId,
            firstTouchAt: sql<Date>`min(${canonicalEvents.occurredAt})`.mapWith(
              (value) => new Date(value),
            ),
          })
          .from(canonicalEvents)
          .where(
            and(
              eq(canonicalEvents.organisationId, input.organisationId),
              isNotNull(canonicalEvents.participantId),
            ),
          )
          .groupBy(canonicalEvents.participantId),
      ]),
  );

  if (activationRows.length === 0) {
    return { connected: false, cohorts: [] };
  }

  const firstTouchByParticipant = new Map<string, Date>();
  for (const row of firstTouchRows) {
    if (row.participantId) {
      firstTouchByParticipant.set(row.participantId, row.firstTouchAt);
    }
  }
  const eventsByParticipant = new Map<string, ActivationEvent[]>();
  for (const row of activationRows) {
    if (!row.participantId) continue;
    const list = eventsByParticipant.get(row.participantId) ?? [];
    list.push({
      eventName: row.eventName,
      occurredAt: row.occurredAt,
      sourceType: row.sourceType,
      verificationStatus: row.verificationStatus,
    });
    eventsByParticipant.set(row.participantId, list);
  }
  const activationByParticipant = new Map<string, Date>();
  for (const [participantId, events] of eventsByParticipant) {
    const activationAt = activationTimeForParticipant({
      events,
      blueprint,
      firstTouchAt: firstTouchByParticipant.get(participantId) ?? null,
    });
    if (activationAt) activationByParticipant.set(participantId, activationAt);
  }
  if (activationByParticipant.size === 0) {
    return { connected: false, cohorts: [] };
  }
  const lastActivityByParticipant = new Map<string, Date>();
  for (const row of activityRows) {
    if (!row.participantId) continue;
    lastActivityByParticipant.set(row.participantId, row.lastActivityAt);
  }

  const now = Date.now();
  const cohorts: RetentionCohort[] = [7, 30, 60, 90].map((windowDays) => {
    let cohortSize = 0;
    let retained = 0;
    let incomplete = 0;
    for (const [participantId, activationAt] of activationByParticipant) {
      const threshold = activationAt.getTime() + windowDays * 86_400_000;
      if (threshold > now) {
        incomplete += 1;
        continue;
      }
      cohortSize += 1;
      const lastActivity = lastActivityByParticipant.get(participantId);
      if (lastActivity && lastActivity.getTime() >= threshold) {
        retained += 1;
      }
    }
    return {
      windowDays,
      cohortSize,
      retained,
      retentionRate: cohortSize > 0 ? retained / cohortSize : null,
      incomplete,
    };
  });

  return { connected: true, cohorts };
}

export { SCORE_FACTOR_KEYS };
