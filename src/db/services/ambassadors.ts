import { and, count, desc, eq, gt, ilike, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  ambassadors,
  ambassadorInvites,
  ambassadorStatusHistory,
  auditLogs,
  cities,
  colleges,
  consents,
  organisations,
  states,
} from "@/db/schema";
import { bumpAnalyticsVersion } from "@/lib/analytics-cache";
import {
  AMBASSADOR_ONBOARDING_CONSENT_TYPE,
  AMBASSADOR_ONBOARDING_POLICY_VERSION,
  isOnboardingConsentAccepted,
  maskEmail,
} from "@/lib/consent";
import { hashToken } from "@/lib/crypto";
import {
  buildPaginationMeta,
  parsePagination,
  type PaginatedResult,
} from "@/lib/pagination";
import type { AmbassadorStatus } from "@/lib/rbac";
import { generateOpaqueToken } from "@/lib/slugs";

const DEFAULT_INVITE_EXPIRY_DAYS = 14;

export class InviteError extends Error {}
export class AmbassadorNotFoundError extends Error {}
export class AmbassadorProfileError extends Error {}

export type InviteResult = {
  inviteUrl: string;
  ambassadorId: string;
};

/**
 * Creates a pending ambassador record and a secure, expiring, single-use
 * invite link. Only the token hash is stored; the plaintext link is
 * returned once so the inviter can send it to the ambassador.
 */
export async function createAmbassadorInvite(input: {
  organisationId: string;
  invitedByUserId: string;
  email: string;
  displayName?: string | null;
  appUrl: string;
  expiresInDays?: number;
}): Promise<InviteResult> {
  const db = getDb();
  const token = generateOpaqueToken(24);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(
    Date.now() +
      (input.expiresInDays ?? DEFAULT_INVITE_EXPIRY_DAYS) * 86_400_000,
  );
  const displayName =
    input.displayName?.trim() || input.email.split("@")[0];
  const normalisedEmail = input.email.trim().toLowerCase();

  const [existingInvite] = await db
    .select({ id: ambassadorInvites.id })
    .from(ambassadorInvites)
    .where(
      and(
        eq(ambassadorInvites.organisationId, input.organisationId),
        eq(ambassadorInvites.status, "pending"),
        gt(ambassadorInvites.expiresAt, new Date()),
        sql`lower(${ambassadorInvites.email}) = ${normalisedEmail}`,
      ),
    )
    .limit(1);
  if (existingInvite) {
    throw new InviteError(
      "A pending invitation already exists for this email.",
    );
  }

  const [existingAmbassador] = await db
    .select({ id: ambassadors.id })
    .from(ambassadors)
    .where(
      and(
        eq(ambassadors.organisationId, input.organisationId),
        sql`lower(${ambassadors.emailProtected}) = ${normalisedEmail}`,
      ),
    )
    .limit(1);
  if (existingAmbassador) {
    throw new InviteError(
      "An ambassador profile already exists for this email.",
    );
  }

  const ambassadorId = await db.transaction(async (tx) => {
    const [ambassador] = await tx
      .insert(ambassadors)
      .values({
        organisationId: input.organisationId,
        displayName,
        emailProtected: input.email,
        status: "pending",
      })
      .returning({ id: ambassadors.id });

    await tx.insert(ambassadorStatusHistory).values({
      organisationId: input.organisationId,
      ambassadorId: ambassador.id,
      fromStatus: null,
      toStatus: "pending",
      changedByUserId: input.invitedByUserId,
      reason: "Invited as ambassador",
    });

    await tx.insert(ambassadorInvites).values({
      organisationId: input.organisationId,
      ambassadorId: ambassador.id,
      email: input.email,
      tokenHash,
      expiresAt,
      invitedByUserId: input.invitedByUserId,
    });

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.invitedByUserId,
      action: "ambassador.invited",
      resourceType: "ambassador",
      resourceId: ambassador.id,
      metadata: { email: input.email },
    });

    return ambassador.id;
  });

  await bumpAnalyticsVersion(input.organisationId);
  return {
    inviteUrl: `${input.appUrl.replace(/\/$/, "")}/invite/${token}`,
    ambassadorId,
  };
}

export type InviteLookup =
  | {
      state: "valid";
      email: string;
      displayName: string;
      organisationName: string;
    }
  | { state: "expired" }
  | { state: "used" }
  | { state: "invalid" };

export async function lookupInvite(token: string): Promise<InviteLookup> {
  const db = getDb();
  const tokenHash = hashToken(token);

  const [row] = await db
    .select({
      inviteStatus: ambassadorInvites.status,
      expiresAt: ambassadorInvites.expiresAt,
      email: ambassadors.emailProtected,
      displayName: ambassadors.displayName,
      organisationName: organisations.name,
    })
    .from(ambassadorInvites)
    .innerJoin(ambassadors, eq(ambassadorInvites.ambassadorId, ambassadors.id))
    .innerJoin(
      organisations,
      eq(ambassadorInvites.organisationId, organisations.id),
    )
    .where(eq(ambassadorInvites.tokenHash, tokenHash))
    .limit(1);

  if (!row) {
    return { state: "invalid" };
  }
  if (row.inviteStatus === "accepted") {
    return { state: "used" };
  }
  if (row.inviteStatus === "revoked") {
    return { state: "invalid" };
  }
  if (row.inviteStatus === "expired" || row.expiresAt.getTime() < Date.now()) {
    return { state: "expired" };
  }
  return {
    state: "valid",
    email: row.email ? maskEmail(row.email) : "your email",
    displayName: row.displayName,
    organisationName: row.organisationName,
  };
}

/**
 * Accepts a pending invite with the signed-in account, links the account
 * to the ambassador record and activates it. The opaque single-use link
 * is the capability; email matching is not enforced for MVP onboarding.
 */
export async function acceptInvite(input: {
  token: string;
  userId: string;
  consentAccepted: boolean;
}): Promise<{ ambassadorId: string }> {
  if (!isOnboardingConsentAccepted(input.consentAccepted)) {
    throw new InviteError("You must accept the privacy notice to join.");
  }
  const db = getDb();
  const tokenHash = hashToken(input.token);

  return db.transaction(async (tx) => {
    const [invite] = await tx
      .select()
      .from(ambassadorInvites)
      .where(eq(ambassadorInvites.tokenHash, tokenHash))
      .limit(1);

    if (!invite || invite.status !== "pending") {
      throw new InviteError("This invitation is no longer valid.");
    }
    if (invite.expiresAt.getTime() < Date.now()) {
      await tx
        .update(ambassadorInvites)
        .set({ status: "expired" })
        .where(eq(ambassadorInvites.id, invite.id));
      throw new InviteError(
        "This invitation has expired. Ask your programme manager for a new one.",
      );
    }
    if (!invite.ambassadorId) {
      throw new InviteError("This invitation is incomplete.");
    }

    const [existingAmbassador] = await tx
      .select({ id: ambassadors.id })
      .from(ambassadors)
      .where(eq(ambassadors.userId, input.userId))
      .limit(1);
    if (existingAmbassador) {
      throw new InviteError(
        "This account is already linked to an ambassador profile.",
      );
    }

    const [ambassadorRow] = await tx
      .select({ id: ambassadors.id, userId: ambassadors.userId })
      .from(ambassadors)
      .where(
        and(
          eq(ambassadors.id, invite.ambassadorId),
          eq(ambassadors.organisationId, invite.organisationId),
        ),
      )
      .limit(1);
    if (!ambassadorRow) {
      throw new InviteError("This invitation is incomplete.");
    }
    if (ambassadorRow.userId && ambassadorRow.userId !== input.userId) {
      throw new InviteError(
        "This invitation has already been linked to another account.",
      );
    }

    const now = new Date();
    const [accepted] = await tx
      .update(ambassadorInvites)
      .set({ status: "accepted", acceptedAt: now })
      .where(
        and(
          eq(ambassadorInvites.id, invite.id),
          eq(ambassadorInvites.status, "pending"),
        ),
      )
      .returning({ id: ambassadorInvites.id });
    if (!accepted) {
      throw new InviteError("This invitation is no longer valid.");
    }

    await tx
      .update(ambassadors)
      .set({
        userId: input.userId,
        status: "active",
        joinDate: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(ambassadors.id, invite.ambassadorId),
          eq(ambassadors.organisationId, invite.organisationId),
        ),
      );

    await tx.insert(ambassadorStatusHistory).values({
      organisationId: invite.organisationId,
      ambassadorId: invite.ambassadorId,
      fromStatus: "pending",
      toStatus: "active",
      changedByUserId: input.userId,
      reason: "Invitation accepted",
    });

    await tx.insert(consents).values({
      organisationId: invite.organisationId,
      ambassadorId: invite.ambassadorId,
      consentType: AMBASSADOR_ONBOARDING_CONSENT_TYPE,
      status: "granted",
      policyVersion: AMBASSADOR_ONBOARDING_POLICY_VERSION,
      source: "invite_accept",
    });

    await tx.insert(auditLogs).values({
      organisationId: invite.organisationId,
      actorUserId: input.userId,
      action: "ambassador.invite_accepted",
      resourceType: "ambassador",
      resourceId: invite.ambassadorId,
      metadata: {
        consentType: AMBASSADOR_ONBOARDING_CONSENT_TYPE,
        policyVersion: AMBASSADOR_ONBOARDING_POLICY_VERSION,
      },
    });

    await bumpAnalyticsVersion(invite.organisationId);
    return { ambassadorId: invite.ambassadorId };
  });
}

export type AmbassadorDirectoryRow = {
  id: string;
  displayName: string;
  status: AmbassadorStatus;
  stateName: string | null;
  cityName: string | null;
  collegeName: string | null;
  joinDate: Date | null;
  createdAt: Date;
};

/** Organisation-scoped directory with search, status and geography filters. */
export async function listAmbassadors(input: {
  organisationId: string;
  search?: string | null;
  status?: AmbassadorStatus | null;
  stateId?: string | null;
  cityId?: string | null;
  collegeId?: string | null;
}): Promise<AmbassadorDirectoryRow[]> {
  const db = getDb();
  const conditions = [eq(ambassadors.organisationId, input.organisationId)];

  if (input.status) {
    conditions.push(eq(ambassadors.status, input.status));
  }
  if (input.stateId) {
    conditions.push(eq(ambassadors.stateId, input.stateId));
  }
  if (input.cityId) {
    conditions.push(eq(ambassadors.cityId, input.cityId));
  }
  if (input.collegeId) {
    conditions.push(eq(ambassadors.collegeId, input.collegeId));
  }
  if (input.search && input.search.length > 0) {
    conditions.push(ilike(ambassadors.displayName, `%${input.search}%`));
  }

  return db
    .select({
      id: ambassadors.id,
      displayName: ambassadors.displayName,
      status: ambassadors.status,
      stateName: states.name,
      cityName: cities.name,
      collegeName: colleges.name,
      joinDate: ambassadors.joinDate,
      createdAt: ambassadors.createdAt,
    })
    .from(ambassadors)
    .leftJoin(states, eq(ambassadors.stateId, states.id))
    .leftJoin(cities, eq(ambassadors.cityId, cities.id))
    .leftJoin(colleges, eq(ambassadors.collegeId, colleges.id))
    .where(and(...conditions))
    .orderBy(desc(ambassadors.createdAt))
    .limit(200);
}

export async function listAmbassadorsPage(input: {
  organisationId: string;
  search?: string | null;
  status?: AmbassadorStatus | null;
  stateId?: string | null;
  cityId?: string | null;
  collegeId?: string | null;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<AmbassadorDirectoryRow>> {
  const db = getDb();
  const { page, pageSize, offset } = parsePagination({
    page: input.page,
    pageSize: input.pageSize,
  });
  const conditions = [eq(ambassadors.organisationId, input.organisationId)];
  if (input.status) conditions.push(eq(ambassadors.status, input.status));
  if (input.stateId) conditions.push(eq(ambassadors.stateId, input.stateId));
  if (input.cityId) conditions.push(eq(ambassadors.cityId, input.cityId));
  if (input.collegeId) {
    conditions.push(eq(ambassadors.collegeId, input.collegeId));
  }
  if (input.search && input.search.length > 0) {
    conditions.push(ilike(ambassadors.displayName, `%${input.search}%`));
  }
  const where = and(...conditions);
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: ambassadors.id,
        displayName: ambassadors.displayName,
        status: ambassadors.status,
        stateName: states.name,
        cityName: cities.name,
        collegeName: colleges.name,
        joinDate: ambassadors.joinDate,
        createdAt: ambassadors.createdAt,
      })
      .from(ambassadors)
      .leftJoin(states, eq(ambassadors.stateId, states.id))
      .leftJoin(cities, eq(ambassadors.cityId, cities.id))
      .leftJoin(colleges, eq(ambassadors.collegeId, colleges.id))
      .where(where)
      .orderBy(desc(ambassadors.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ total: count() }).from(ambassadors).where(where),
  ]);
  const total = Number(totalRows[0]?.total ?? 0);
  return { rows, ...buildPaginationMeta({ total, page, pageSize }) };
}

export type AmbassadorStatusCounts = {
  total: number;
  active: number;
  pending: number;
  inactive: number;
  suspended: number;
  archived: number;
};

export async function countAmbassadorsByStatus(
  organisationId: string,
): Promise<AmbassadorStatusCounts> {
  const db = getDb();
  const rows = await db
    .select({ status: ambassadors.status, total: count() })
    .from(ambassadors)
    .where(eq(ambassadors.organisationId, organisationId))
    .groupBy(ambassadors.status);

  const counts: AmbassadorStatusCounts = {
    total: 0,
    active: 0,
    pending: 0,
    inactive: 0,
    suspended: 0,
    archived: 0,
  };
  for (const row of rows) {
    counts[row.status] = row.total;
    counts.total += row.total;
  }
  return counts;
}

/**
 * Changes an ambassador status with a full audit trail. Status policy is
 * manual and evidence-based: inactivity alone never triggers a change.
 */
export async function changeAmbassadorStatus(input: {
  organisationId: string;
  ambassadorId: string;
  toStatus: AmbassadorStatus;
  changedByUserId: string;
  reason?: string | null;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    const [ambassador] = await tx
      .select({ id: ambassadors.id, status: ambassadors.status })
      .from(ambassadors)
      .where(
        and(
          eq(ambassadors.id, input.ambassadorId),
          eq(ambassadors.organisationId, input.organisationId),
        ),
      )
      .limit(1);

    if (!ambassador) {
      throw new AmbassadorNotFoundError(
        "Ambassador not found in this organisation.",
      );
    }
    if (ambassador.status === input.toStatus) {
      return;
    }

    await tx
      .update(ambassadors)
      .set({ status: input.toStatus, updatedAt: new Date() })
      .where(eq(ambassadors.id, input.ambassadorId));

    await tx.insert(ambassadorStatusHistory).values({
      organisationId: input.organisationId,
      ambassadorId: input.ambassadorId,
      fromStatus: ambassador.status,
      toStatus: input.toStatus,
      changedByUserId: input.changedByUserId,
      reason: input.reason ?? null,
    });

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.changedByUserId,
      action: "ambassador.status_changed",
      resourceType: "ambassador",
      resourceId: input.ambassadorId,
      metadata: {
        from: ambassador.status,
        to: input.toStatus,
        reason: input.reason ?? null,
      },
    });
  });
  await bumpAnalyticsVersion(input.organisationId);
}

export type AmbassadorProfileDetails = {
  id: string;
  organisationId: string;
  displayName: string;
  profileImage: string | null;
  publicProfileUrl: string | null;
  stateId: string | null;
  cityId: string | null;
  collegeId: string | null;
  affiliation: string | null;
  status: AmbassadorStatus;
  joinDate: Date | null;
};

export async function getAmbassadorProfile(input: {
  ambassadorId: string;
  organisationId: string;
}): Promise<AmbassadorProfileDetails> {
  const db = getDb();
  const [row] = await db
    .select({
      id: ambassadors.id,
      organisationId: ambassadors.organisationId,
      displayName: ambassadors.displayName,
      profileImage: ambassadors.profileImage,
      publicProfileUrl: ambassadors.publicProfileUrl,
      stateId: ambassadors.stateId,
      cityId: ambassadors.cityId,
      collegeId: ambassadors.collegeId,
      affiliation: ambassadors.affiliation,
      status: ambassadors.status,
      joinDate: ambassadors.joinDate,
    })
    .from(ambassadors)
    .where(
      and(
        eq(ambassadors.id, input.ambassadorId),
        eq(ambassadors.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!row) {
    throw new AmbassadorNotFoundError(
      "Ambassador not found in this organisation.",
    );
  }
  return row;
}

/**
 * Updates the ambassador's own profile. Only the ambassador's own record in
 * their organisation can be changed, and the change is written to the audit
 * log. Email is never editable here.
 */
export async function updateAmbassadorProfile(input: {
  ambassadorId: string;
  organisationId: string;
  actorUserId: string;
  displayName: string;
  stateId?: string | null;
  cityId?: string | null;
  collegeId?: string | null;
  affiliation?: string | null;
  publicProfileUrl?: string | null;
}): Promise<AmbassadorProfileDetails> {
  const displayName = input.displayName.trim();
  if (displayName.length < 2 || displayName.length > 120) {
    throw new AmbassadorProfileError(
      "Display name must be between 2 and 120 characters.",
    );
  }
  const affiliation = input.affiliation?.trim() || null;
  if (affiliation && affiliation.length > 160) {
    throw new AmbassadorProfileError(
      "Affiliation must be 160 characters or fewer.",
    );
  }
  const publicProfileUrl = input.publicProfileUrl?.trim() || null;
  if (publicProfileUrl) {
    try {
      const url = new URL(publicProfileUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("Unsupported protocol");
      }
    } catch {
      throw new AmbassadorProfileError(
        "Public profile URL must be a valid http(s) URL.",
      );
    }
  }
  const db = getDb();
  const [existing] = await db
    .select({ id: ambassadors.id })
    .from(ambassadors)
    .where(
      and(
        eq(ambassadors.id, input.ambassadorId),
        eq(ambassadors.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!existing) {
    throw new AmbassadorNotFoundError(
      "Ambassador not found in this organisation.",
    );
  }
  await db
    .update(ambassadors)
    .set({
      displayName,
      stateId: input.stateId ?? null,
      cityId: input.cityId ?? null,
      collegeId: input.collegeId ?? null,
      affiliation,
      publicProfileUrl,
      updatedAt: new Date(),
    })
    .where(eq(ambassadors.id, input.ambassadorId));
  await db.insert(auditLogs).values({
    organisationId: input.organisationId,
    actorUserId: input.actorUserId,
    action: "ambassador.profile_updated",
    resourceType: "ambassador",
    resourceId: input.ambassadorId,
  });
  await bumpAnalyticsVersion(input.organisationId);
  return getAmbassadorProfile({
    ambassadorId: input.ambassadorId,
    organisationId: input.organisationId,
  });
}
