import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, participants } from "./identity";
import { ambassadors } from "./ambassadors";
import { campaignSources, campaigns } from "./campaigns";
import { events } from "./events";

/** Provenance for every canonical event. */
export const sourceType = pgEnum("source_type", [
  "native",
  "integration",
  "participant_report",
  "import",
  "admin",
  "simulated",
]);

/** Verification status for every canonical event. */
export const verificationStatus = pgEnum("verification_status", [
  "observed",
  "integration_verified",
  "participant_reported",
  "imported",
  "admin_verified",
  "simulated",
]);

export const integrationStatus = pgEnum("integration_status", [
  "active",
  "inactive",
  "revoked",
]);

/** Allow-listed metadata only. No API keys, tokens, prompts or request bodies. */
export type CanonicalEventMetadata = Record<
  string,
  string | number | boolean | null
>;

/**
 * Universal webhook, SDK and connector integrations. Secrets are stored as
 * hashes; the plaintext secret is shown once and never logged.
 */
export const integrations = pgTable(
  "integrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    name: text("name").notNull(),
    status: integrationStatus("status").notNull().default("active"),
    secretHash: text("secret_hash"),
    /** AES-256-GCM encrypted secret, needed server-side for HMAC checks. */
    encryptedSecret: text("encrypted_secret"),
    allowedEventNames: jsonb("allowed_event_names").$type<string[]>()
      .notNull()
      .default([]),
    encryptedConfiguration: text("encrypted_configuration"),
    lastEventAt: timestamp("last_event_at", { withTimezone: true }),
    /** Cumulative rejected webhook attempts for delivery health. */
    failureCount: integer("failure_count").notNull().default(0),
    lastError: text("last_error"),
    lastErrorAt: timestamp("last_error_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("integrations_org_status_idx").on(t.organisationId, t.status),
  ],
);

/**
 * The universal event ingestion store. Every tracking source writes here
 * through the same pipeline: native tracking, signed webhooks, SDK events,
 * imports, admin actions and the labelled simulator.
 * Simulated events are excluded from production reports and must be
 * visibly labelled everywhere.
 */
export const canonicalEvents = pgTable(
  "canonical_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    /** Unique per organisation; rejects duplicate ingestion. */
    externalEventId: text("external_event_id").notNull(),
    eventName: text("event_name").notNull(),
    ambassadorId: uuid("ambassador_id").references(() => ambassadors.id),
    campaignId: uuid("campaign_id").references(() => campaigns.id),
    campaignSourceId: uuid("campaign_source_id").references(
      () => campaignSources.id,
    ),
    /** The ambassador event record this telemetry is linked to. */
    eventRecordId: uuid("event_record_id").references(() => events.id),
    participantId: uuid("participant_id").references(() => participants.id),
    integrationId: uuid("integration_id").references(() => integrations.id),
    sourceType: sourceType("source_type").notNull(),
    verificationStatus: verificationStatus("verification_status").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    metadata: jsonb("metadata").$type<CanonicalEventMetadata>()
      .notNull()
      .default({}),
  },
  (t) => [
    uniqueIndex("canonical_events_org_external_id_unique").on(
      t.organisationId,
      t.externalEventId,
    ),
    index("canonical_events_org_name_time_idx").on(
      t.organisationId,
      t.eventName,
      t.occurredAt,
    ),
    index("canonical_events_org_participant_idx").on(
      t.organisationId,
      t.participantId,
      t.eventName,
    ),
    index("canonical_events_org_ambassador_idx").on(
      t.organisationId,
      t.ambassadorId,
      t.occurredAt,
    ),
    index("canonical_events_org_source_idx").on(
      t.organisationId,
      t.campaignSourceId,
      t.occurredAt,
    ),
    index("canonical_events_org_verification_idx").on(
      t.organisationId,
      t.verificationStatus,
    ),
    index("canonical_events_org_source_type_idx").on(
      t.organisationId,
      t.sourceType,
    ),
  ],
);
