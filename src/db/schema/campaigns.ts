import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, users } from "./identity";

export const campaignStatus = pgEnum("campaign_status", [
  "draft",
  "active",
  "paused",
  "completed",
  "archived",
]);

/**
 * The Activation Blueprint: each organisation defines what "activated"
 * means for its product, with required events, a time window and
 * verification rules. Metrics are recalculated from these definitions.
 */
export const activationDefinitions = pgTable("activation_definitions", {
  id: uuid("id").primaryKey().defaultRandom(),
  organisationId: uuid("organisation_id")
    .notNull()
    .references(() => organisations.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  requiredEvents: jsonb("required_events").$type<string[]>()
    .notNull()
    .default([]),
  supportingEvents: jsonb("supporting_events").$type<string[]>()
    .notNull()
    .default([]),
  timeWindowDays: integer("time_window_days").notNull().default(30),
  builderCriteria: jsonb("builder_criteria").$type<Record<string, unknown>>(),
  retentionCriteria: jsonb("retention_criteria").$type<Record<
    string,
    unknown
  >>(),
  verificationRules: jsonb("verification_rules").$type<Record<
    string,
    unknown
  >>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const campaigns = pgTable(
  "campaigns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** Product/API launch, ambassador recruitment, campus tour, hackathon, etc. */
    campaignType: text("campaign_type").notNull(),
    description: text("description"),
    objective: text("objective"),
    ownerId: text("owner_id").references(() => users.id),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    /** Target geography in India, kept as reference data text for now. */
    targetGeography: text("target_geography"),
    budgetAmount: numeric("budget_amount", { precision: 12, scale: 2 }),
    budgetCurrency: text("budget_currency").notNull().default("INR"),
    status: campaignStatus("status").notNull().default("draft"),
    activationDefinitionId: uuid("activation_definition_id").references(
      () => activationDefinitions.id,
    ),
    conversionWindowDays: integer("conversion_window_days")
      .notNull()
      .default(30),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("campaigns_org_status_idx").on(t.organisationId, t.status, t.startsAt),
  ],
);

/**
 * Tracked sources with unique opaque slugs. A click is never counted as
 * API adoption.
 */
export const campaignSources = pgTable(
  "campaign_sources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    channel: text("channel"),
    sourceSlug: text("source_slug").notNull(),
    destinationPath: text("destination_path"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("campaign_sources_slug_unique").on(t.sourceSlug),
    index("campaign_sources_campaign_idx").on(t.campaignId, t.isActive),
  ],
);
