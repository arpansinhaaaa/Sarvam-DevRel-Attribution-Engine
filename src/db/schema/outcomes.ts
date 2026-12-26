import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, participants, users } from "./identity";
import { ambassadors } from "./ambassadors";
import { campaigns } from "./campaigns";
import { events } from "./events";

export const submissionStatus = pgEnum("submission_status", [
  "submitted",
  "under_review",
  "approved",
  "changes_requested",
  "not_eligible",
]);

/**
 * Developer project submissions. GitHub activity is evidence of activity,
 * never automatic proof of project quality; a human reviewer decides.
 */
export const projectSubmissions = pgTable(
  "project_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id),
    eventId: uuid("event_id").references(() => events.id),
    repositoryUrl: text("repository_url"),
    demoUrl: text("demo_url"),
    description: text("description"),
    status: submissionStatus("status").notNull().default("submitted"),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("project_submissions_org_status_idx").on(
      t.organisationId,
      t.status,
      t.submittedAt,
    ),
    index("project_submissions_org_campaign_idx").on(
      t.organisationId,
      t.campaignId,
      t.status,
    ),
  ],
);

/** Human review decisions with reasons; Prism output is stored as assistance only. */
export const projectReviews = pgTable(
  "project_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    submissionId: uuid("submission_id")
      .notNull()
      .references(() => projectSubmissions.id, { onDelete: "cascade" }),
    reviewerUserId: text("reviewer_user_id").references(() => users.id),
    decision: text("decision").notNull(),
    reason: text("reason"),
    /** Stored Prism payload: model id, rubric version, probabilities. */
    prismPayload: jsonb("prism_payload").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("project_reviews_submission_idx").on(t.organisationId, t.submissionId),
  ],
);

/**
 * Referral relationships. Explicit referral codes, tracked links or
 * user-declared relationships only. Never inferred from shared names,
 * colleges, email similarity or social graph scraping. A participant is
 * never double-counted across referral levels.
 */
export const referralRelationships = pgTable(
  "referral_relationships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    referredParticipantId: uuid("referred_participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    referrerAmbassadorId: uuid("referrer_ambassador_id").references(
      () => ambassadors.id,
    ),
    referrerParticipantId: uuid("referrer_participant_id").references(
      () => participants.id,
    ),
    /** referral_code | tracked_link | declared */
    method: text("method").notNull(),
    referralCode: text("referral_code"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("referral_relationships_org_ambassador_idx").on(
      t.organisationId,
      t.referrerAmbassadorId,
    ),
    index("referral_relationships_org_participant_idx").on(
      t.organisationId,
      t.referredParticipantId,
    ),
    index("referral_relationships_org_created_idx").on(
      t.organisationId,
      t.createdAt,
    ),
  ],
);
