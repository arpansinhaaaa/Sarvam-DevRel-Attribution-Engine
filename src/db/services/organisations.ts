import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  deletionAuditLogs,
  organisationMembers,
  organisations,
} from "@/db/schema";
import { workspaceMembershipsKey } from "@/lib/cache-keys";
import { invalidateCacheKey, invalidateCacheKeys } from "@/lib/shared-cache";
import { randomSlugSuffix, slugify } from "@/lib/slugs";

export type CreatedOrganisation = {
  id: string;
  slug: string;
};

/**
 * Creates an organisation with the given user as its owner. Slug
 * collisions are retried with a random suffix; the unique index on
 * organisations.slug is the final guarantee.
 */
export async function createOrganisationForUser(input: {
  userId: string;
  name: string;
  website?: string | null;
  logoDataUrl?: string | null;
  accentColor?: string | null;
}): Promise<CreatedOrganisation> {
  const db = getDb();
  const baseSlug = slugify(input.name) || "organisation";

  let slug = baseSlug;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const [existing] = await db
      .select({ id: organisations.id })
      .from(organisations)
      .where(eq(organisations.slug, slug))
      .limit(1);
    if (!existing) {
      break;
    }
    slug = `${baseSlug}-${randomSlugSuffix(4)}`;
  }

  const organisation = await db.transaction(async (tx) => {
    const [organisation] = await tx
      .insert(organisations)
      .values({
        name: input.name,
        slug,
        website: input.website ?? null,
        logoDataUrl: input.logoDataUrl ?? null,
        accentColor: input.accentColor ?? null,
      })
      .returning({
        id: organisations.id,
        slug: organisations.slug,
      });

    await tx.insert(organisationMembers).values({
      organisationId: organisation.id,
      userId: input.userId,
      role: "organisation_owner",
    });

    await tx.insert(auditLogs).values({
      organisationId: organisation.id,
      actorUserId: input.userId,
      action: "organisation.created",
      resourceType: "organisation",
      resourceId: organisation.id,
      metadata: { name: input.name },
    });

    return organisation;
  });
  await invalidateCacheKey(workspaceMembershipsKey(input.userId));
  return organisation;
}

/**
 * Updates the organisation logo and accent colour. Pass null to clear a
 * field. Values must already be validated by the caller.
 */
export async function updateOrganisationBranding(input: {
  organisationId: string;
  actorUserId: string;
  logoDataUrl: string | null;
  accentColor: string | null;
}): Promise<void> {
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx
      .update(organisations)
      .set({
        logoDataUrl: input.logoDataUrl,
        accentColor: input.accentColor,
      })
      .where(eq(organisations.id, input.organisationId));
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "organisation.branding_updated",
      resourceType: "organisation",
      resourceId: input.organisationId,
      metadata: {
        hasLogo: Boolean(input.logoDataUrl),
        accentColor: input.accentColor,
      },
    });
  });
  const members = await db
    .select({ userId: organisationMembers.userId })
    .from(organisationMembers)
    .where(eq(organisationMembers.organisationId, input.organisationId));
  await invalidateCacheKeys(
    members.map((member) => workspaceMembershipsKey(member.userId)),
  );
}

export class OrganisationDeletionError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "not_found"
      | "forbidden"
      | "confirmation_mismatch",
  ) {
    super(message);
  }
}

/** Typed confirmation must match the organisation name exactly. */
export function matchesOrganisationConfirmation(
  organisationName: string,
  confirmName: string,
): boolean {
  const typed = confirmName.trim();
  return typed.length > 0 && typed === organisationName.trim();
}

/**
 * Deletes an organisation and every organisation-scoped row through the
 * existing ON DELETE CASCADE foreign keys. Owner only, with typed
 * confirmation. Writes an immutable deletion audit record that survives the
 * cascade so the deletion can still be traced.
 */
export async function deleteOrganisation(input: {
  organisationId: string;
  actorUserId: string;
  confirmName: string;
}): Promise<{ deleted: true }> {
  const db = getDb();
  const [organisation] = await db
    .select({
      id: organisations.id,
      name: organisations.name,
      slug: organisations.slug,
    })
    .from(organisations)
    .where(eq(organisations.id, input.organisationId))
    .limit(1);
  if (!organisation) {
    throw new OrganisationDeletionError(
      "Organisation not found.",
      "not_found",
    );
  }

  const [membership] = await db
    .select({ role: organisationMembers.role })
    .from(organisationMembers)
    .where(
      and(
        eq(organisationMembers.organisationId, input.organisationId),
        eq(organisationMembers.userId, input.actorUserId),
      ),
    )
    .limit(1);
  if (!membership || membership.role !== "organisation_owner") {
    throw new OrganisationDeletionError(
      "Only the organisation owner can delete the organisation.",
      "forbidden",
    );
  }

  if (!matchesOrganisationConfirmation(organisation.name, input.confirmName)) {
    throw new OrganisationDeletionError(
      "Type the organisation name exactly to confirm deletion.",
      "confirmation_mismatch",
    );
  }

  const members = await db
    .select({ userId: organisationMembers.userId })
    .from(organisationMembers)
    .where(eq(organisationMembers.organisationId, input.organisationId));

  await db.transaction(async (tx) => {
    await tx.insert(deletionAuditLogs).values({
      organisationId: organisation.id,
      organisationName: organisation.name,
      actorUserId: input.actorUserId,
      action: "organisation.deleted",
      resourceType: "organisation",
      resourceId: organisation.id,
      metadata: { name: organisation.name, slug: organisation.slug },
    });
    await tx
      .delete(organisations)
      .where(eq(organisations.id, organisation.id));
  });
  await invalidateCacheKeys(
    members.map((member) => workspaceMembershipsKey(member.userId)),
  );

  return { deleted: true };
}
