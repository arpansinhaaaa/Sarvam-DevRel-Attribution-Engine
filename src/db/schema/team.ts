import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { inviteStatus } from "./ambassadors";
import { organisations, organisationRole, users } from "./identity";

/**
 * Pending team invitations. The token is stored hashed; the raw token is
 * only sent in the invite email. Roles are limited to non-owner DevRel
 * roles so ownership can only move through an explicit transfer.
 */
export const organisationInvites = pgTable(
  "organisation_invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: organisationRole("role").notNull(),
    tokenHash: text("token_hash").notNull(),
    status: inviteStatus("status").notNull().default("pending"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    invitedByUserId: text("invited_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("organisation_invites_token_unique").on(t.tokenHash),
    index("organisation_invites_org_status_idx").on(
      t.organisationId,
      t.status,
    ),
    index("organisation_invites_org_email_idx").on(t.organisationId, t.email),
  ],
);
