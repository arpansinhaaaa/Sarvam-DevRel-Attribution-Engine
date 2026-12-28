import { and, desc, eq, gt, lte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  notifications,
  organisationInvites,
  organisationMembers,
  organisations,
  users,
} from "@/db/schema";
import { hashToken } from "@/lib/crypto";
import { workspaceMembershipsKey } from "@/lib/cache-keys";
import { invalidateCacheKey } from "@/lib/shared-cache";
import { generateOpaqueToken } from "@/lib/slugs";
import {
  DEFAULT_TEAM_INVITE_EXPIRY_DAYS,
  isTeamRole,
  normaliseTeamEmail,
  TEAM_ROLES,
  teamRoleLabel,
  type TeamRole,
} from "@/lib/team";

export {
  DEFAULT_TEAM_INVITE_EXPIRY_DAYS,
  isTeamRole,
  normaliseTeamEmail,
  TEAM_ROLES,
  teamRoleLabel,
  type TeamRole,
};

export class TeamError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "validation"
      | "not_found"
      | "conflict"
      | "forbidden" = "validation",
  ) {
    super(message);
    this.name = "TeamError";
  }
}

export async function getOrganisationName(
  organisationId: string,
): Promise<string> {
  const db = getDb();
  const [row] = await db
    .select({ name: organisations.name })
    .from(organisations)
    .where(eq(organisations.id, organisationId))
    .limit(1);
  return row?.name ?? "the organisation";
}

export type TeamMemberRow = {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date;
};

export async function listTeamMembers(
  organisationId: string,
): Promise<TeamMemberRow[]> {
  const db = getDb();
  return db
    .select({
      id: organisationMembers.id,
      userId: organisationMembers.userId,
      name: users.name,
      email: users.email,
      role: organisationMembers.role,
      createdAt: organisationMembers.createdAt,
    })
    .from(organisationMembers)
    .innerJoin(users, eq(organisationMembers.userId, users.id))
    .where(eq(organisationMembers.organisationId, organisationId))
    .orderBy(organisationMembers.createdAt)
    .limit(200);
}

export type TeamInviteRow = {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: Date;
  createdAt: Date;
};

export async function listTeamInvites(
  organisationId: string,
): Promise<TeamInviteRow[]> {
  const db = getDb();
  await db
    .update(organisationInvites)
    .set({ status: "expired" })
    .where(
      and(
        eq(organisationInvites.organisationId, organisationId),
        eq(organisationInvites.status, "pending"),
        lte(organisationInvites.expiresAt, new Date()),
      ),
    );
  return db
    .select({
      id: organisationInvites.id,
      email: organisationInvites.email,
      role: organisationInvites.role,
      status: organisationInvites.status,
      expiresAt: organisationInvites.expiresAt,
      createdAt: organisationInvites.createdAt,
    })
    .from(organisationInvites)
    .where(
      and(
        eq(organisationInvites.organisationId, organisationId),
        eq(organisationInvites.status, "pending"),
      ),
    )
    .orderBy(desc(organisationInvites.createdAt))
    .limit(200);
}

export async function createTeamInvite(input: {
  organisationId: string;
  invitedByUserId: string;
  email: string;
  role: string;
  appUrl: string;
  expiresInDays?: number;
}): Promise<{
  id: string;
  email: string;
  role: TeamRole;
  expiresAt: Date;
  inviteUrl: string;
}> {
  const role = input.role;
  if (!isTeamRole(role)) {
    throw new TeamError("Choose a valid team role.");
  }
  const email = normaliseTeamEmail(input.email);
  if (!email || !email.includes("@")) {
    throw new TeamError("Enter a valid email address.");
  }
  const db = getDb();

  const [existingMember] = await db
    .select({ id: organisationMembers.id })
    .from(organisationMembers)
    .innerJoin(users, eq(organisationMembers.userId, users.id))
    .where(
      and(
        eq(organisationMembers.organisationId, input.organisationId),
        sql`lower(${users.email}) = ${email}`,
      ),
    )
    .limit(1);
  if (existingMember) {
    throw new TeamError(
      "This person is already a member of the organisation.",
      "conflict",
    );
  }

  const [existingInvite] = await db
    .select({ id: organisationInvites.id })
    .from(organisationInvites)
    .where(
      and(
        eq(organisationInvites.organisationId, input.organisationId),
        eq(organisationInvites.status, "pending"),
        gt(organisationInvites.expiresAt, new Date()),
        sql`lower(${organisationInvites.email}) = ${email}`,
      ),
    )
    .limit(1);
  if (existingInvite) {
    throw new TeamError(
      "A pending invitation already exists for this email.",
      "conflict",
    );
  }

  const token = generateOpaqueToken(24);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(
    Date.now() +
      (input.expiresInDays ?? DEFAULT_TEAM_INVITE_EXPIRY_DAYS) * 86_400_000,
  );
  const inviteUrl = `${input.appUrl.replace(/\/+$/, "")}/team-invite/${token}`;

  const invite = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(organisationInvites)
      .values({
        organisationId: input.organisationId,
        email,
        role,
        tokenHash,
        expiresAt,
        invitedByUserId: input.invitedByUserId,
      })
      .returning({
        id: organisationInvites.id,
        email: organisationInvites.email,
        expiresAt: organisationInvites.expiresAt,
      });
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.invitedByUserId,
      action: "team.invite_created",
      resourceType: "organisation_invite",
      resourceId: inserted.id,
      metadata: { role },
    });
    return inserted;
  });

  return {
    id: invite.id,
    email: invite.email,
    role,
    expiresAt: invite.expiresAt,
    inviteUrl,
  };
}

export async function revokeTeamInvite(input: {
  organisationId: string;
  inviteId: string;
  actorUserId: string;
}): Promise<void> {
  const db = getDb();
  const [updated] = await db
    .update(organisationInvites)
    .set({ status: "revoked" })
    .where(
      and(
        eq(organisationInvites.id, input.inviteId),
        eq(organisationInvites.organisationId, input.organisationId),
        eq(organisationInvites.status, "pending"),
      ),
    )
    .returning({ id: organisationInvites.id });
  if (!updated) {
    throw new TeamError("Invitation not found.", "not_found");
  }
  await db.insert(auditLogs).values({
    organisationId: input.organisationId,
    actorUserId: input.actorUserId,
    action: "team.invite_revoked",
    resourceType: "organisation_invite",
    resourceId: input.inviteId,
  });
}

export type TeamInvitePreview = {
  valid: boolean;
  reason?: string;
  organisationName?: string;
  role?: TeamRole;
  email?: string;
  expiresAt?: Date;
};

export async function getTeamInvitePreview(
  token: string,
): Promise<TeamInvitePreview> {
  const db = getDb();
  const tokenHash = hashToken(token);
  const [row] = await db
    .select({
      status: organisationInvites.status,
      expiresAt: organisationInvites.expiresAt,
      email: organisationInvites.email,
      role: organisationInvites.role,
      organisationName: organisations.name,
    })
    .from(organisationInvites)
    .innerJoin(
      organisations,
      eq(organisationInvites.organisationId, organisations.id),
    )
    .where(eq(organisationInvites.tokenHash, tokenHash))
    .limit(1);
  if (!row) {
    return { valid: false, reason: "This invitation link is not valid." };
  }
  if (row.status !== "pending") {
    return { valid: false, reason: "This invitation is no longer valid." };
  }
  if (row.expiresAt.getTime() <= Date.now()) {
    return {
      valid: false,
      reason:
        "This invitation has expired. Ask the organisation owner for a new one.",
    };
  }
  if (!isTeamRole(row.role)) {
    return { valid: false, reason: "This invitation has an invalid role." };
  }
  return {
    valid: true,
    organisationName: row.organisationName,
    role: row.role,
    email: row.email,
    expiresAt: row.expiresAt,
  };
}

export async function acceptTeamInvite(input: {
  token: string;
  userId: string;
}): Promise<{
  organisationId: string;
  role: TeamRole;
  inviter: { id: string; name: string; email: string } | null;
}> {
  const db = getDb();
  const tokenHash = hashToken(input.token);
  const result = await db.transaction(async (tx) => {
    const [invite] = await tx
      .select()
      .from(organisationInvites)
      .where(eq(organisationInvites.tokenHash, tokenHash))
      .limit(1);
    if (!invite || invite.status !== "pending") {
      throw new TeamError("This invitation is no longer valid.", "not_found");
    }
    if (invite.expiresAt.getTime() <= Date.now()) {
      await tx
        .update(organisationInvites)
        .set({ status: "expired" })
        .where(eq(organisationInvites.id, invite.id));
      throw new TeamError("This invitation has expired.", "validation");
    }
    if (!isTeamRole(invite.role)) {
      throw new TeamError("This invitation has an invalid role.", "validation");
    }
    const [user] = await tx
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, input.userId))
      .limit(1);
    if (!user) {
      throw new TeamError("Your account could not be found.", "not_found");
    }
    if (normaliseTeamEmail(user.email) !== normaliseTeamEmail(invite.email)) {
      throw new TeamError(
        `This invitation was sent to ${invite.email}. Sign in with that account to accept it.`,
        "forbidden",
      );
    }
    const [existingMember] = await tx
      .select({ id: organisationMembers.id })
      .from(organisationMembers)
      .where(
        and(
          eq(organisationMembers.organisationId, invite.organisationId),
          eq(organisationMembers.userId, input.userId),
        ),
      )
      .limit(1);
    if (!existingMember) {
      await tx.insert(organisationMembers).values({
        organisationId: invite.organisationId,
        userId: input.userId,
        role: invite.role,
      });
    }
    await tx
      .update(organisationInvites)
      .set({ status: "accepted", acceptedAt: new Date() })
      .where(eq(organisationInvites.id, invite.id));
    await tx.insert(auditLogs).values({
      organisationId: invite.organisationId,
      actorUserId: input.userId,
      action: "team.invite_accepted",
      resourceType: "organisation_invite",
      resourceId: invite.id,
      metadata: { role: invite.role },
    });
    if (invite.invitedByUserId) {
      await tx.insert(notifications).values({
        organisationId: invite.organisationId,
        userId: invite.invitedByUserId,
        type: "team_invite_accepted",
        title: "Team invitation accepted",
        body: `${user.email} joined the organisation as ${teamRoleLabel(invite.role)}.`,
      });
    }
    let inviter: { id: string; name: string; email: string } | null = null;
    if (invite.invitedByUserId) {
      const [inviterRow] = await tx
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(eq(users.id, invite.invitedByUserId))
        .limit(1);
      inviter = inviterRow ?? null;
    }
    return {
      organisationId: invite.organisationId,
      role: invite.role,
      inviter,
    };
  });
  await invalidateCacheKey(workspaceMembershipsKey(input.userId));
  return result;
}

export async function updateTeamMemberRole(input: {
  organisationId: string;
  memberId: string;
  role: string;
  actorUserId: string;
}): Promise<void> {
  if (!isTeamRole(input.role)) {
    throw new TeamError("Choose a valid team role.");
  }
  const db = getDb();
  const [member] = await db
    .select({
      id: organisationMembers.id,
      role: organisationMembers.role,
      userId: organisationMembers.userId,
    })
    .from(organisationMembers)
    .where(
      and(
        eq(organisationMembers.id, input.memberId),
        eq(organisationMembers.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!member) {
    throw new TeamError("Team member not found.", "not_found");
  }
  if (member.role === "organisation_owner") {
    throw new TeamError(
      "Transfer ownership before changing the owner's role.",
      "forbidden",
    );
  }
  if (member.role === input.role) return;
  await db
    .update(organisationMembers)
    .set({ role: input.role })
    .where(eq(organisationMembers.id, member.id));
  await db.insert(auditLogs).values({
    organisationId: input.organisationId,
    actorUserId: input.actorUserId,
    action: "team.member_role_changed",
    resourceType: "organisation_member",
    resourceId: member.id,
    metadata: { fromRole: member.role, toRole: input.role },
  });
  await invalidateCacheKey(workspaceMembershipsKey(member.userId));
}

export async function removeTeamMember(input: {
  organisationId: string;
  memberId: string;
  actorUserId: string;
}): Promise<void> {
  const db = getDb();
  const [member] = await db
    .select({
      id: organisationMembers.id,
      role: organisationMembers.role,
      userId: organisationMembers.userId,
    })
    .from(organisationMembers)
    .where(
      and(
        eq(organisationMembers.id, input.memberId),
        eq(organisationMembers.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!member) {
    throw new TeamError("Team member not found.", "not_found");
  }
  if (member.role === "organisation_owner") {
    throw new TeamError(
      "The organisation owner cannot be removed. Transfer ownership first.",
      "forbidden",
    );
  }
  if (member.userId === input.actorUserId) {
    throw new TeamError("You cannot remove yourself.", "forbidden");
  }
  await db
    .delete(organisationMembers)
    .where(eq(organisationMembers.id, member.id));
  await db.insert(auditLogs).values({
    organisationId: input.organisationId,
    actorUserId: input.actorUserId,
    action: "team.member_removed",
    resourceType: "organisation_member",
    resourceId: member.id,
    metadata: { role: member.role },
  });
  await invalidateCacheKey(workspaceMembershipsKey(member.userId));
}

export async function transferOwnership(input: {
  organisationId: string;
  newOwnerMemberId: string;
  actorUserId: string;
}): Promise<void> {
  const db = getDb();
  let newOwnerUserId: string | null = null;
  await db.transaction(async (tx) => {
    const [actor] = await tx
      .select({
        id: organisationMembers.id,
        role: organisationMembers.role,
      })
      .from(organisationMembers)
      .where(
        and(
          eq(organisationMembers.organisationId, input.organisationId),
          eq(organisationMembers.userId, input.actorUserId),
        ),
      )
      .limit(1);
    if (!actor || actor.role !== "organisation_owner") {
      throw new TeamError(
        "Only the organisation owner can transfer ownership.",
        "forbidden",
      );
    }
    const [target] = await tx
      .select({
        id: organisationMembers.id,
        role: organisationMembers.role,
        userId: organisationMembers.userId,
      })
      .from(organisationMembers)
      .where(
        and(
          eq(organisationMembers.id, input.newOwnerMemberId),
          eq(organisationMembers.organisationId, input.organisationId),
        ),
      )
      .limit(1);
    if (!target) {
      throw new TeamError("Team member not found.", "not_found");
    }
    if (target.id === actor.id) {
      throw new TeamError("You already own this organisation.", "validation");
    }
    newOwnerUserId = target.userId;
    await tx
      .update(organisationMembers)
      .set({ role: "organisation_admin" })
      .where(eq(organisationMembers.id, actor.id));
    await tx
      .update(organisationMembers)
      .set({ role: "organisation_owner" })
      .where(eq(organisationMembers.id, target.id));
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "team.ownership_transferred",
      resourceType: "organisation_member",
      resourceId: target.id,
      metadata: {
        fromUserId: input.actorUserId,
        toUserId: target.userId,
      },
    });
  });
  await invalidateCacheKey(workspaceMembershipsKey(input.actorUserId));
  if (newOwnerUserId) {
    await invalidateCacheKey(workspaceMembershipsKey(newOwnerUserId));
  }
}
