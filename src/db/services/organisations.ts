import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, organisationMembers, organisations } from "@/db/schema";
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

  return db.transaction(async (tx) => {
    const [organisation] = await tx
      .insert(organisations)
      .values({
        name: input.name,
        slug,
        website: input.website ?? null,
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
}
