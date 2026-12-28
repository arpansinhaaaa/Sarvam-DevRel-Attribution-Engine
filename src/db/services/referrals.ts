import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import {
  ambassadors,
  auditLogs,
  canonicalEvents,
  participants,
  projectSubmissions,
  referralRelationships,
} from "@/db/schema";
import { getActiveActivationDefinition } from "@/db/services/activation";
import { bumpAnalyticsVersion } from "@/lib/analytics-cache";
import {
  activationTimeForParticipant,
  isBuilder,
  isRetainedParticipant,
  type ActivationEvent,
} from "@/lib/activation-blueprint";
import { isVerifiedApiActivation } from "@/lib/events";

export class ReferralError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ReferralError";
    this.status = status;
  }
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export type ReferralMethod = "referral_code" | "tracked_link" | "declared";

export type ReferralOutcome = {
  activated: boolean;
  verifiedBuilder: boolean;
  retained: boolean;
};

export type ReferralGraphNode = {
  id: string;
  type: "ambassador" | "developer";
  label: string;
  outcomes: ReferralOutcome;
};

export type ReferralGraphEdge = {
  id: string;
  fromId: string;
  toId: string;
  method: string;
  referralCode: string | null;
  createdAt: string;
};

export type ReferralGraph = {
  nodes: ReferralGraphNode[];
  edges: ReferralGraphEdge[];
  summary: {
    ambassadors: number;
    developers: number;
    referrals: number;
    activatedReferrals: number;
    verifiedBuilderReferrals: number;
    retainedReferrals: number;
  };
};

export type ParticipantReferral = {
  id: string;
  method: string;
  referralCode: string | null;
  createdAt: string;
  referrerType: "ambassador" | "developer";
  referrerId: string;
  referrerLabel: string;
};

/**
 * Resolves a referral code to an ambassador or participant in the same
 * organisation. The code is the referrer's id, so no schema change is needed
 * and a code from another organisation is never accepted.
 */
export async function resolveReferralCode(input: {
  organisationId: string;
  code: string;
}): Promise<
  | { referrerAmbassadorId: string }
  | { referrerParticipantId: string }
  | null
> {
  const code = input.code.trim();
  if (!isUuid(code)) return null;
  const db = getDb();
  const [ambassador] = await db
    .select({ id: ambassadors.id })
    .from(ambassadors)
    .where(
      and(
        eq(ambassadors.organisationId, input.organisationId),
        eq(ambassadors.id, code),
      ),
    )
    .limit(1);
  if (ambassador) return { referrerAmbassadorId: ambassador.id };

  const [participant] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(
      and(
        eq(participants.organisationId, input.organisationId),
        eq(participants.id, code),
      ),
    )
    .limit(1);
  if (participant) return { referrerParticipantId: participant.id };
  return null;
}

/**
 * Records a referral relationship once per referred participant. A second
 * call for the same participant returns the existing row so retries and
 * duplicate registrations never double-count.
 */
export async function recordReferral(input: {
  organisationId: string;
  referredParticipantId: string;
  referrerAmbassadorId?: string | null;
  referrerParticipantId?: string | null;
  method: ReferralMethod;
  referralCode?: string | null;
}): Promise<{ id: string; created: boolean }> {
  if (!input.referrerAmbassadorId && !input.referrerParticipantId) {
    throw new ReferralError("A referrer is required.", 400);
  }
  if (input.referrerParticipantId === input.referredParticipantId) {
    throw new ReferralError("A developer cannot refer themselves.", 400);
  }
  const db = getDb();
  const [existing] = await db
    .select({ id: referralRelationships.id })
    .from(referralRelationships)
    .where(
      and(
        eq(referralRelationships.organisationId, input.organisationId),
        eq(
          referralRelationships.referredParticipantId,
          input.referredParticipantId,
        ),
      ),
    )
    .limit(1);
  if (existing) return { id: existing.id, created: false };

  const [row] = await db
    .insert(referralRelationships)
    .values({
      organisationId: input.organisationId,
      referredParticipantId: input.referredParticipantId,
      referrerAmbassadorId: input.referrerAmbassadorId ?? null,
      referrerParticipantId: input.referrerParticipantId ?? null,
      method: input.method,
      referralCode: input.referralCode ?? null,
    })
    .returning({ id: referralRelationships.id });
  await bumpAnalyticsVersion(input.organisationId);
  return { id: row.id, created: true };
}

/**
 * Records a referral declared by a programme team member. Both the referred
 * developer and the referrer must belong to the organisation.
 */
export async function declareReferral(input: {
  organisationId: string;
  referredParticipantId: string;
  referrerAmbassadorId?: string | null;
  referrerParticipantId?: string | null;
  actorUserId: string;
}): Promise<{ id: string; created: boolean }> {
  if (!input.referrerAmbassadorId && !input.referrerParticipantId) {
    throw new ReferralError("Choose an ambassador or developer as the referrer.", 400);
  }
  const db = getDb();
  const [referred] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(
      and(
        eq(participants.organisationId, input.organisationId),
        eq(participants.id, input.referredParticipantId),
      ),
    )
    .limit(1);
  if (!referred) {
    throw new ReferralError("Developer not found in this organisation.", 404);
  }

  if (input.referrerAmbassadorId) {
    const [ambassador] = await db
      .select({ id: ambassadors.id })
      .from(ambassadors)
      .where(
        and(
          eq(ambassadors.organisationId, input.organisationId),
          eq(ambassadors.id, input.referrerAmbassadorId),
        ),
      )
      .limit(1);
    if (!ambassador) {
      throw new ReferralError("Ambassador not found in this organisation.", 404);
    }
  }
  if (input.referrerParticipantId) {
    if (input.referrerParticipantId === input.referredParticipantId) {
      throw new ReferralError("A developer cannot refer themselves.", 400);
    }
    const [referrer] = await db
      .select({ id: participants.id })
      .from(participants)
      .where(
        and(
          eq(participants.organisationId, input.organisationId),
          eq(participants.id, input.referrerParticipantId),
        ),
      )
      .limit(1);
    if (!referrer) {
      throw new ReferralError("Referrer not found in this organisation.", 404);
    }
  }

  const result = await recordReferral({
    organisationId: input.organisationId,
    referredParticipantId: input.referredParticipantId,
    referrerAmbassadorId: input.referrerAmbassadorId ?? null,
    referrerParticipantId: input.referrerParticipantId ?? null,
    method: "declared",
  });

  if (result.created) {
    await db.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "referral.declared",
      resourceType: "participant",
      resourceId: input.referredParticipantId,
      metadata: {
        referralId: result.id,
        referrerAmbassadorId: input.referrerAmbassadorId ?? null,
        referrerParticipantId: input.referrerParticipantId ?? null,
      },
    });
  }

  return result;
}

type OutcomeInput = {
  events: ActivationEvent[];
  projectStatuses: string[];
  blueprint: Awaited<ReturnType<typeof getActiveActivationDefinition>>;
  firstTouchAt: Date | null;
  now: Date;
};

/** Pure outcome calculation so the graph badges can be tested. */
export function computeReferralOutcome(input: OutcomeInput): ReferralOutcome {
  const activated = input.events.some((event) =>
    isVerifiedApiActivation({
      eventName: event.eventName,
      sourceType: event.sourceType,
      verificationStatus: event.verificationStatus,
    }),
  );
  const verifiedBuilder = isBuilder({
    projectStatuses: input.projectStatuses,
    blueprint: input.blueprint,
  });
  const activationAt = activationTimeForParticipant({
    events: input.events,
    blueprint: input.blueprint,
    firstTouchAt: input.firstTouchAt,
  });
  const retained = activationAt
    ? isRetainedParticipant({
        activationAt,
        events: input.events,
        blueprint: input.blueprint,
        now: input.now,
      }).retained
    : false;
  return { activated, verifiedBuilder, retained };
}

/**
 * Builds the referral graph for an organisation: ambassadors and developers
 * as nodes, referral relationships as edges, and outcome badges on each
 * developer. Only stored referral relationships are shown; nothing is
 * inferred from names, colleges or email similarity.
 */
export async function getReferralGraph(input: {
  organisationId: string;
  now?: Date;
}): Promise<ReferralGraph> {
  const db = getDb();
  const now = input.now ?? new Date();
  const blueprint = await getActiveActivationDefinition(input.organisationId);
  const relationships = await db
    .select({
      id: referralRelationships.id,
      referredParticipantId: referralRelationships.referredParticipantId,
      referrerAmbassadorId: referralRelationships.referrerAmbassadorId,
      referrerParticipantId: referralRelationships.referrerParticipantId,
      method: referralRelationships.method,
      referralCode: referralRelationships.referralCode,
      createdAt: referralRelationships.createdAt,
    })
    .from(referralRelationships)
    .where(eq(referralRelationships.organisationId, input.organisationId))
    .orderBy(desc(referralRelationships.createdAt));

  const ambassadorIds = new Set<string>();
  const participantIds = new Set<string>();
  for (const relationship of relationships) {
    if (relationship.referrerAmbassadorId) {
      ambassadorIds.add(relationship.referrerAmbassadorId);
    }
    if (relationship.referrerParticipantId) {
      participantIds.add(relationship.referrerParticipantId);
    }
    participantIds.add(relationship.referredParticipantId);
  }

  const ambassadorRows =
    ambassadorIds.size > 0
      ? await db
          .select({ id: ambassadors.id, displayName: ambassadors.displayName })
          .from(ambassadors)
          .where(
            and(
              eq(ambassadors.organisationId, input.organisationId),
              inArray(ambassadors.id, [...ambassadorIds]),
            ),
          )
      : [];
  const participantRows =
    participantIds.size > 0
      ? await db
          .select({
            id: participants.id,
            displayName: participants.displayName,
            createdAt: participants.createdAt,
          })
          .from(participants)
          .where(
            and(
              eq(participants.organisationId, input.organisationId),
              inArray(participants.id, [...participantIds]),
            ),
          )
      : [];

  const eventRows =
    participantIds.size > 0
      ? await db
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
              eq(canonicalEvents.organisationId, input.organisationId),
              inArray(canonicalEvents.participantId, [...participantIds]),
            ),
          )
      : [];
  const submissionRows =
    participantIds.size > 0
      ? await db
          .select({
            participantId: projectSubmissions.participantId,
            status: projectSubmissions.status,
          })
          .from(projectSubmissions)
          .where(
            and(
              eq(projectSubmissions.organisationId, input.organisationId),
              inArray(projectSubmissions.participantId, [...participantIds]),
            ),
          )
      : [];

  const eventsByParticipant = new Map<string, ActivationEvent[]>();
  for (const row of eventRows) {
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
  const statusesByParticipant = new Map<string, string[]>();
  for (const row of submissionRows) {
    const list = statusesByParticipant.get(row.participantId) ?? [];
    list.push(row.status);
    statusesByParticipant.set(row.participantId, list);
  }
  const createdAtByParticipant = new Map<string, Date>();
  for (const row of participantRows) {
    createdAtByParticipant.set(row.id, row.createdAt);
  }

  const nodes: ReferralGraphNode[] = [];
  for (const row of ambassadorRows) {
    nodes.push({
      id: row.id,
      type: "ambassador",
      label: row.displayName,
      outcomes: { activated: false, verifiedBuilder: false, retained: false },
    });
  }
  for (const row of participantRows) {
    const events = eventsByParticipant.get(row.id) ?? [];
    const firstTouchAt = createdAtByParticipant.get(row.id) ?? null;
    nodes.push({
      id: row.id,
      type: "developer",
      label: row.displayName ?? "Unnamed developer",
      outcomes: computeReferralOutcome({
        events,
        projectStatuses: statusesByParticipant.get(row.id) ?? [],
        blueprint,
        firstTouchAt,
        now,
      }),
    });
  }

  const edges: ReferralGraphEdge[] = [];
  for (const relationship of relationships) {
    const fromId =
      relationship.referrerAmbassadorId ?? relationship.referrerParticipantId;
    if (!fromId) continue;
    edges.push({
      id: relationship.id,
      fromId,
      toId: relationship.referredParticipantId,
      method: relationship.method,
      referralCode: relationship.referralCode,
      createdAt: relationship.createdAt.toISOString(),
    });
  }

  const referredIds = new Set(
    relationships.map((relationship) => relationship.referredParticipantId),
  );
  const nodeById = new Map(nodes.map((node) => [node.id, node]));
  let activatedReferrals = 0;
  let verifiedBuilderReferrals = 0;
  let retainedReferrals = 0;
  for (const id of referredIds) {
    const node = nodeById.get(id);
    if (!node) continue;
    if (node.outcomes.activated) activatedReferrals += 1;
    if (node.outcomes.verifiedBuilder) verifiedBuilderReferrals += 1;
    if (node.outcomes.retained) retainedReferrals += 1;
  }

  return {
    nodes,
    edges,
    summary: {
      ambassadors: ambassadorRows.length,
      developers: participantRows.length,
      referrals: edges.length,
      activatedReferrals,
      verifiedBuilderReferrals,
      retainedReferrals,
    },
  };
}

/** Ambassadors and other developers that can be chosen as a referrer. */
export async function listReferralOptions(input: {
  organisationId: string;
  excludeParticipantId?: string;
}): Promise<{
  ambassadors: { id: string; displayName: string }[];
  developers: { id: string; displayName: string }[];
}> {
  const db = getDb();
  const [ambassadorRows, participantRows] = await Promise.all([
    db
      .select({ id: ambassadors.id, displayName: ambassadors.displayName })
      .from(ambassadors)
      .where(eq(ambassadors.organisationId, input.organisationId))
      .orderBy(asc(ambassadors.displayName))
      .limit(200),
    db
      .select({ id: participants.id, displayName: participants.displayName })
      .from(participants)
      .where(eq(participants.organisationId, input.organisationId))
      .orderBy(asc(participants.displayName))
      .limit(200),
  ]);
  return {
    ambassadors: ambassadorRows,
    developers: participantRows
      .filter((row) => row.id !== input.excludeParticipantId)
      .map((row) => ({
        id: row.id,
        displayName: row.displayName ?? "Unnamed developer",
      })),
  };
}

/** Referrals where this developer is the referred person or the referrer. */
export async function getParticipantReferrals(input: {
  organisationId: string;
  participantId: string;
}): Promise<{ referredBy: ParticipantReferral[]; referred: ParticipantReferral[] }> {
  const db = getDb();
  const rows = await db
    .select({
      id: referralRelationships.id,
      referredParticipantId: referralRelationships.referredParticipantId,
      referrerAmbassadorId: referralRelationships.referrerAmbassadorId,
      referrerParticipantId: referralRelationships.referrerParticipantId,
      method: referralRelationships.method,
      referralCode: referralRelationships.referralCode,
      createdAt: referralRelationships.createdAt,
    })
    .from(referralRelationships)
    .where(eq(referralRelationships.organisationId, input.organisationId))
    .orderBy(desc(referralRelationships.createdAt));

  const ambassadorIds = new Set<string>();
  const participantIds = new Set<string>();
  for (const row of rows) {
    if (row.referrerAmbassadorId) ambassadorIds.add(row.referrerAmbassadorId);
    if (row.referrerParticipantId) participantIds.add(row.referrerParticipantId);
    participantIds.add(row.referredParticipantId);
  }

  const ambassadorRows =
    ambassadorIds.size > 0
      ? await db
          .select({ id: ambassadors.id, displayName: ambassadors.displayName })
          .from(ambassadors)
          .where(
            and(
              eq(ambassadors.organisationId, input.organisationId),
              inArray(ambassadors.id, [...ambassadorIds]),
            ),
          )
      : [];
  const participantRows =
    participantIds.size > 0
      ? await db
          .select({
            id: participants.id,
            displayName: participants.displayName,
          })
          .from(participants)
          .where(
            and(
              eq(participants.organisationId, input.organisationId),
              inArray(participants.id, [...participantIds]),
            ),
          )
      : [];
  const ambassadorLabels = new Map(
    ambassadorRows.map((row) => [row.id, row.displayName]),
  );
  const participantLabels = new Map(
    participantRows.map((row) => [row.id, row.displayName ?? "Unnamed developer"]),
  );

  const referredBy: ParticipantReferral[] = [];
  const referred: ParticipantReferral[] = [];
  for (const row of rows) {
    const base = {
      id: row.id,
      method: row.method,
      referralCode: row.referralCode,
      createdAt: row.createdAt.toISOString(),
    };
    if (row.referredParticipantId === input.participantId) {
      if (row.referrerAmbassadorId) {
        referredBy.push({
          ...base,
          referrerType: "ambassador",
          referrerId: row.referrerAmbassadorId,
          referrerLabel:
            ambassadorLabels.get(row.referrerAmbassadorId) ?? "Ambassador",
        });
      } else if (row.referrerParticipantId) {
        referredBy.push({
          ...base,
          referrerType: "developer",
          referrerId: row.referrerParticipantId,
          referrerLabel:
            participantLabels.get(row.referrerParticipantId) ??
            "Unnamed developer",
        });
      }
    } else if (row.referrerParticipantId === input.participantId) {
      referred.push({
        ...base,
        referrerType: "developer",
        referrerId: row.referredParticipantId,
        referrerLabel:
          participantLabels.get(row.referredParticipantId) ??
          "Unnamed developer",
      });
    }
  }
  return { referredBy, referred };
}
