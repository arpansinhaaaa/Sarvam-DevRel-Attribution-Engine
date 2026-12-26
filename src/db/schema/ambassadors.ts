import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, users } from "./identity";
import { cities, colleges, states } from "./geography";

export const ambassadorStatus = pgEnum("ambassador_status", [
  "pending",
  "active",
  "inactive",
  "suspended",
  "archived",
]);

export const inviteStatus = pgEnum("invite_status", [
  "pending",
  "accepted",
  "expired",
  "revoked",
]);

export const ambassadorCohorts = pgTable("ambassador_cohorts", {
  id: uuid("id").primaryKey().defaultRandom(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const ambassadorTags = pgTable(
  "ambassador_tags",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("ambassador_tags_org_name_unique").on(t.organisationId, t.name),
  ],
);

/**
 * The central object of the Ambassador Intelligence Hub. userId is null
 * until the invited ambassador creates an account. Status changes are
 * policy-driven and never automatic from inactivity alone.
 */
export const ambassadors = pgTable(
  "ambassadors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id),
    displayName: text("display_name").notNull(),
    emailProtected: text("email_protected"),
    profileImage: text("profile_image"),
    publicProfileUrl: text("public_profile_url"),
    stateId: uuid("state_id").references(() => states.id),
    cityId: uuid("city_id").references(() => cities.id),
    collegeId: uuid("college_id").references(() => colleges.id),
    /** Course/department or professional affiliation, if supplied. */
    affiliation: text("affiliation"),
    cohortId: uuid("cohort_id").references(() => ambassadorCohorts.id),
    /** Date the ambassador was accepted/onboarded. */
    joinDate: timestamp("join_date", { withTimezone: true }),
    status: ambassadorStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("ambassadors_org_status_idx").on(t.organisationId, t.status),
    index("ambassadors_org_state_idx").on(t.organisationId, t.stateId),
    index("ambassadors_org_city_idx").on(t.organisationId, t.cityId),
    index("ambassadors_org_college_idx").on(t.organisationId, t.collegeId),
    index("ambassadors_org_join_date_idx").on(t.organisationId, t.joinDate),
  ],
);

export const ambassadorTagAssignments = pgTable(
  "ambassador_tag_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    ambassadorId: uuid("ambassador_id")
      .notNull()
      .references(() => ambassadors.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => ambassadorTags.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("ambassador_tag_assignments_unique").on(
      t.ambassadorId,
      t.tagId,
    ),
  ],
);

/** Full audit trail of ambassador status transitions. */
export const ambassadorStatusHistory = pgTable(
  "ambassador_status_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    ambassadorId: uuid("ambassador_id")
      .notNull()
      .references(() => ambassadors.id, { onDelete: "cascade" }),
    fromStatus: ambassadorStatus("from_status"),
    toStatus: ambassadorStatus("to_status").notNull(),
    changedByUserId: text("changed_by_user_id").references(() => users.id),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("ambassador_status_history_ambassador_idx").on(
      t.ambassadorId,
      t.createdAt,
    ),
    index("ambassador_status_history_org_created_idx").on(
      t.organisationId,
      t.createdAt,
    ),
  ],
);

/** Secure, expiring, single-use invite links for ambassador onboarding. */
export const ambassadorInvites = pgTable(
  "ambassador_invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    ambassadorId: uuid("ambassador_id").references(() => ambassadors.id, {
      onDelete: "cascade",
    }),
    email: text("email"),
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
    uniqueIndex("ambassador_invites_token_unique").on(t.tokenHash),
    index("ambassador_invites_org_status_idx").on(t.organisationId, t.status),
    index("ambassador_invites_ambassador_idx").on(t.ambassadorId),
  ],
);
