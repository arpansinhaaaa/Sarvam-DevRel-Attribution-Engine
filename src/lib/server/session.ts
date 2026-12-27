import { and, eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/db";
import {
  ambassadors,
  organisationMembers,
  organisations,
} from "@/db/schema";
import {
  WORKSPACE_CACHE_TTL_MS,
  workspaceAmbassadorKey,
  workspaceMembershipsKey,
} from "@/lib/cache-keys";
import {
  ambassadorWorkspaceAccess,
  resolveOrganisationAccess,
  type AmbassadorStatus,
  type OrganisationAccess,
  type OrganisationRole,
} from "@/lib/rbac";
import { cachedValue } from "@/lib/shared-cache";

export type { OrganisationAccess };

export const ACTIVE_ORGANISATION_COOKIE = "active_organisation_id";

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
  logoDataUrl: string | null;
  accentColor: string | null;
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

  // Memberships and the ambassador link are cached for a short window so
  // every navigation does not repeat the same reads. The session check above
  // stays per request, and mutations invalidate these keys explicitly.
  const memberships = await cachedValue(
    workspaceMembershipsKey(user.id),
    async () => {
      const db = getDb();
      return db
        .select({
          organisationId: organisations.id,
          organisationName: organisations.name,
          organisationSlug: organisations.slug,
          role: organisationMembers.role,
          logoDataUrl: organisations.logoDataUrl,
          accentColor: organisations.accentColor,
        })
        .from(organisationMembers)
        .innerJoin(
          organisations,
          eq(organisationMembers.organisationId, organisations.id),
        )
        .where(eq(organisationMembers.userId, user.id));
    },
    WORKSPACE_CACHE_TTL_MS,
  );

  const ambassador = await cachedValue(
    workspaceAmbassadorKey(user.id),
    async () => {
      const db = getDb();
      const ambassadorRows = await db
        .select({
          id: ambassadors.id,
          organisationId: ambassadors.organisationId,
          status: ambassadors.status,
        })
        .from(ambassadors)
        .where(eq(ambassadors.userId, user.id))
        .limit(1);
      return ambassadorRows[0] ?? null;
    },
    WORKSPACE_CACHE_TTL_MS,
  );

  return {
    user,
    memberships,
    ambassador,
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
    return resolveOrganisationAccess({
      membershipRole: membership.role,
      ambassadorId: null,
    });
  }

  const [ambassador] = await db
    .select({ id: ambassadors.id, status: ambassadors.status })
    .from(ambassadors)
    .where(
      and(
        eq(ambassadors.userId, userId),
        eq(ambassadors.organisationId, organisationId),
      ),
    )
    .limit(1);
  if (!ambassador || !ambassadorWorkspaceAccess(ambassador.status)) {
    return null;
  }
  return resolveOrganisationAccess({
    membershipRole: null,
    ambassadorId: ambassador.id,
  });
}

/**
 * Returns the membership selected in the organisation switcher cookie,
 * falling back to the first membership. The cookie is only a preference;
 * every query still enforces organisation scoping server-side.
 */
export async function getActiveMembership(
  context: WorkspaceContext,
): Promise<Membership | null> {
  if (context.memberships.length === 0) return null;
  const cookieStore = await cookies();
  const selected = cookieStore.get(ACTIVE_ORGANISATION_COOKIE)?.value;
  return (
    context.memberships.find(
      (membership) => membership.organisationId === selected,
    ) ?? context.memberships[0]
  );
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
