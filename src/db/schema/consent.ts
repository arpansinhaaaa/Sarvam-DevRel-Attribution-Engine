import {
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, participants } from "./identity";
import { ambassadors } from "./ambassadors";

export const consentStatus = pgEnum("consent_status", ["granted", "withdrawn"]);

export const consents = pgTable(
  "consents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id").references(() => participants.id),
    ambassadorId: uuid("ambassador_id").references(() => ambassadors.id),
    consentType: text("consent_type").notNull(),
    status: consentStatus("status").notNull().default("granted"),
    policyVersion: text("policy_version"),
    capturedAt: timestamp("captured_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    withdrawnAt: timestamp("withdrawn_at", { withTimezone: true }),
    source: text("source"),
  },
  (t) => [
    index("consents_org_participant_idx").on(t.organisationId, t.participantId),
  ],
);

/**
 * Consent-based identity mapping. Never merge identities based only on
 * similar names or unverified identifiers.
 */
export const identityLinks = pgTable(
  "identity_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    externalSubjectId: text("external_subject_id"),
    provider: text("provider").notNull(),
    consentId: uuid("consent_id").references(() => consents.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("identity_links_unique").on(
      t.organisationId,
      t.participantId,
      t.provider,
      t.externalSubjectId,
    ),
  ],
);

/** First-party pseudonymous visitor identity. */
export const visitors = pgTable(
  "visitors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    anonymousId: text("anonymous_id").notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("visitors_org_anonymous_unique").on(
      t.organisationId,
      t.anonymousId,
    ),
  ],
);
