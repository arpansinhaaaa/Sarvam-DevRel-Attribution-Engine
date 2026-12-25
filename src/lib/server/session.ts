import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/db";
import {
  ambassadors,
  organisationMembers,
  organisations,
} from "@/db/schema";
import type { AmbassadorStatus, OrganisationRole } from "@/lib/rbac";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

export type Membership = {
  organisationId: string;
  organisationName: string;
  organisationSlug: string;
  role: OrganisationRole;
};

export type AmbassadorProfile = {
  id: string;
  organisationId: string;
  status: AmbassadorStatus;
};

export type WorkspaceContext = {
  user: SessionUser;
  memberships: Membership[];
  ambassador: AmbassadorProfile | null;
};

export type OrganisationAccess = {
  role: OrganisationRole;
  /** Set when the user is an ambassador in this organisation. */
  ambassadorId: string | null;
};

/** Returns the signed-in user, or null for anonymous visitors. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return null;
  }
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  };
}

/**
 * The workspace routing context: one account, routed by its roles.
 * A DevRel member lands in the company workspace, an ambassador in the
 * limited ambassador workspace. Routing is convenience; the server
 * enforces the difference on every request.
 */
export async function getWorkspaceContext(): Promise<WorkspaceContext | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }
  const db = getDb();

  const memberships = await db
    .select({
      organisationId: organisations.id,
      organisationName: organisations.name,
      organisationSlug: organisations.slug,
      role: organisationMembers.role,
    })
    .from(organisationMembers)
    .innerJoin(
      organisations,
      eq(organisationMembers.organisationId, organisations.id),
    )
    .where(eq(organisationMembers.userId, user.id));

  const ambassadorRows = await db
    .select({
      id: ambassadors.id,
      organisationId: ambassadors.organisationId,
      status: ambassadors.status,
    })
    .from(ambassadors)
    .where(eq(ambassadors.userId, user.id))
    .limit(1);

  return {
    user,
    memberships,
    ambassador: ambassadorRows[0] ?? null,
  };
}

/**
 * Resolves a user's access to one organisation: a DevRel membership role,
 * or the ambassador role when the user is linked to an ambassador record
 * in that organisation. Returns null when the user has no access.
 */
export async function getOrganisationAccess(
  userId: string,
  organisationId: string,
): Promise<OrganisationAccess | null> {
  const db = getDb();
  const [membership] = await db
    .select({ role: organisationMembers.role })
    .from(organisationMembers)
    .where(
      and(
        eq(organisationMembers.userId, userId),
        eq(organisationMembers.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (membership) {
    return { role: membership.role, ambassadorId: null };
  }

  const [ambassador] = await db
    .select({ id: ambassadors.id })
    .from(ambassadors)
    .where(
      and(
        eq(ambassadors.userId, userId),
        eq(ambassadors.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (ambassador) {
    return { role: "ambassador", ambassadorId: ambassador.id };
  }
  return null;
}

/**
 * Server-side organisation access check used by every organisation-scoped
 * route. Throws when the user has no membership in that organisation.
 */
export async function requireOrganisationRole(
  userId: string,
  organisationId: string,
): Promise<OrganisationRole> {
  const db = getDb();
  const [membership] = await db
    .select({ role: organisationMembers.role })
    .from(organisationMembers)
    .where(
      and(
        eq(organisationMembers.userId, userId),
        eq(organisationMembers.organisationId, organisationId),
      ),
    )
    .limit(1);

  if (!membership) {
    throw new Error("You do not have access to this organisation.");
  }
  return membership.role;
}

/**
 * Per-request cached context so layouts and pages share a single lookup.
 */
export const getWorkspaceContextCached = cache(getWorkspaceContext);
