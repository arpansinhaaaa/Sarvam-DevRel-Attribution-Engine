import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, participants, users } from "./identity";
import { ambassadors } from "./ambassadors";
import { campaignSources, campaigns } from "./campaigns";
import { canonicalEvents } from "./telemetry";

/** Factor-level detail stored with every score snapshot. */
export type ScoreFactorDetail = {
  score: number;
  weight: number;
  sourceMetric: string;
  explanation: string;
  insufficientData: boolean;
};

/**
 * The Ambassador Potential Score configuration. Weights are configurable by
 * organisation admins and every change is audit-logged. The score is a
 * programme decision-support signal, never a measure of a person's worth,
 * and never a basis for automatic demotion or suspension.
 */
export const ambassadorScoreConfigs = pgTable(
  "ambassador_score_configs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    weights: jsonb("weights").$type<Record<string, number>>().notNull(),
    rubricVersion: text("rubric_version").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdByUserId: text("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("ambassador_score_configs_org_idx").on(
      t.organisationId,
      t.isActive,
    ),
  ],
);

/**
 * Snapshot of a computed potential score with per-factor detail. Missing
 * data marks the factor "insufficient data" and lowers evidence coverage;
 * it never silently becomes zero performance.
 */
export const ambassadorScoreSnapshots = pgTable(
  "ambassador_score_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    ambassadorId: uuid("ambassador_id")
      .notNull()
      .references(() => ambassadors.id, { onDelete: "cascade" }),
    configId: uuid("config_id").references(() => ambassadorScoreConfigs.id),
    /** 0-100 overall decision-support score. */
    score: numeric("score", { precision: 5, scale: 2 }).notNull(),
    factors: jsonb("factors").$type<Record<string, ScoreFactorDetail>>()
      .notNull(),
    evidenceCoverage: numeric("evidence_coverage", {
      precision: 5,
      scale: 2,
    })
      .notNull()
      .default("0"),
    insufficientFactors: jsonb("insufficient_factors").$type<string[]>()
      .notNull()
      .default([]),
    computedAt: timestamp("computed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("ambassador_score_snapshots_ambassador_idx").on(
      t.organisationId,
      t.ambassadorId,
      t.computedAt,
    ),
  ],
);

/**
 * First-touch and last-touch attribution records. Descriptive, never causal:
 * an attributed outcome means the platform observed a qualifying journey.
 * Unattributed outcomes stay unattributed instead of being forced onto a source.
 */
export const attributionRecords = pgTable(
  "attribution_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    campaignId: uuid("campaign_id").references(() => campaigns.id),
    campaignSourceId: uuid("campaign_source_id").references(
      () => campaignSources.id,
    ),
    conversionEventId: uuid("conversion_event_id").references(
      () => canonicalEvents.id,
    ),
    /** first_touch | last_touch */
    model: text("model").notNull(),
    conversionWindowDays: integer("conversion_window_days")
      .notNull()
      .default(30),
    calculatedAt: timestamp("calculated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("attribution_records_unique").on(
      t.organisationId,
      t.participantId,
      t.conversionEventId,
      t.model,
    ),
    index("attribution_records_org_campaign_idx").on(
      t.organisationId,
      t.campaignId,
      t.model,
    ),
    index("attribution_records_org_participant_idx").on(
      t.organisationId,
      t.participantId,
    ),
  ],
);
