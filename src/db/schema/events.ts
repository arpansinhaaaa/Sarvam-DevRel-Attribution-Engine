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
import { organisations, participants, users } from "./identity";
import { ambassadorCohorts, ambassadors } from "./ambassadors";
import { campaignSources, campaigns } from "./campaigns";
import { cities, colleges, states } from "./geography";

export const eventStatus = pgEnum("event_status", [
  "draft",
  "submitted",
  "approved",
  "rejected",
  "completed",
  "cancelled",
]);

export const eventFormat = pgEnum("event_format", [
  "online",
  "offline",
  "hybrid",
]);

export const organiserRole = pgEnum("organiser_role", [
  "primary",
  "co_organiser",
]);

export const reportStatus = pgEnum("report_status", [
  "submitted",
  "approved",
  "changes_requested",
  "rejected",
]);

/** Supporting evidence attached to an event report. No secrets, no request bodies. */
export type EventEvidence = {
  agendaUrl?: string;
  photosUrls?: string[];
  eventPageUrl?: string;
  attendanceExportUrl?: string;
  slidesUrl?: string;
  recordingUrl?: string;
  reportUrl?: string;
  projectLinks?: string[];
};

/** One rubric item checked by the event report review agent. */
export type EventReviewRubricItem = {
  key: string;
  label: string;
  weight: number;
  present: boolean;
};

/** Claimed report number compared with tracked registrations/attendance. */
export type EventReviewCrossCheck = {
  key: string;
  label: string;
  claimed: number;
  tracked: number | null;
  consistent: boolean;
  note: string;
};

export type EventReviewFlag = {
  question: string;
  answer: string;
  probability: number;
};

/**
 * Stored output of the event report review agent. The agent only drafts a
 * recommendation; a DevRel manager always makes the final decision.
 */
export type EventReviewAgentResult = {
  recommendation: "approve" | "request_changes" | "needs_more_evidence";
  confidence: number;
  rubricVersion: string;
  modelId: string;
  prismModelId?: string;
  liveModelCall: boolean;
  /** True when the primary chat model failed and the fallback answered. */
  usedFallback?: boolean;
  rubric: EventReviewRubricItem[];
  crossChecks: EventReviewCrossCheck[];
  reasons: string[];
  summary: string;
  flags?: EventReviewFlag[];
};

/**
 * Events can be created by ambassadors (with DevRel review) or directly by
 * DevRel managers as organisers, per the owner instruction. Event types are
 * configurable: workshop, meetup, hackathon, buildathon, webinar, college
 * session, study group, community event, conference, other.
 */
export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    eventType: text("event_type").notNull(),
    description: text("description"),
    objectives: text("objectives"),
    campaignId: uuid("campaign_id").references(() => campaigns.id),
    cohortId: uuid("cohort_id").references(() => ambassadorCohorts.id),
    stateId: uuid("state_id").references(() => states.id),
    cityId: uuid("city_id").references(() => cities.id),
    collegeId: uuid("college_id").references(() => colleges.id),
    venue: text("venue"),
    format: eventFormat("format").notNull().default("offline"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    registrationUrl: text("registration_url"),
    capacity: integer("capacity"),
    status: eventStatus("status").notNull().default("draft"),
    createdByUserId: text("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("events_org_status_idx").on(t.organisationId, t.status, t.startsAt),
    index("events_org_type_idx").on(t.organisationId, t.eventType),
    index("events_org_state_idx").on(t.organisationId, t.stateId),
    index("events_org_city_idx").on(t.organisationId, t.cityId),
    index("events_org_college_idx").on(t.organisationId, t.collegeId),
  ],
);

/** Primary organiser and optional co-organisers: ambassadors or DevRel members. */
export const eventOrganisers = pgTable(
  "event_organisers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    ambassadorId: uuid("ambassador_id").references(() => ambassadors.id),
    devrelUserId: text("devrel_user_id").references(() => users.id),
    organiserRole: organiserRole("organiser_role").notNull().default("primary"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("event_organisers_event_idx").on(t.eventId),
    index("event_organisers_org_role_event_idx").on(
      t.organisationId,
      t.organiserRole,
      t.eventId,
    ),
  ],
);

/**
 * Post-event report with actual outcomes. Claimed numbers are
 * cross-checked against tracked registrations and attendance, and only
 * approved reports feed official dashboards and leaderboards.
 */
export const eventReports = pgTable(
  "event_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    attendanceCount: integer("attendance_count").notNull().default(0),
    newDevelopersCount: integer("new_developers_count").notNull().default(0),
    activatedDevelopersCount: integer("activated_developers_count")
      .notNull()
      .default(0),
    projectSubmissionsCount: integer("project_submissions_count")
      .notNull()
      .default(0),
    verifiedProjectsCount: integer("verified_projects_count")
      .notNull()
      .default(0),
    reportText: text("report_text"),
    lessonsLearned: text("lessons_learned"),
    evidence: jsonb("evidence").$type<EventEvidence>(),
    /** Draft recommendation from the review agent; never an approval. */
    agentReview: jsonb("agent_review").$type<EventReviewAgentResult>(),
    status: reportStatus("status").notNull().default("submitted"),
    reviewedByUserId: text("reviewed_by_user_id").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("event_reports_event_unique").on(t.eventId),
    index("event_reports_org_status_event_idx").on(
      t.organisationId,
      t.status,
      t.eventId,
    ),
  ],
);

/** Deduplicated registrations attributed to an event, campaign or source. */
export const registrations = pgTable(
  "registrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").references(() => events.id, {
      onDelete: "cascade",
    }),
    campaignId: uuid("campaign_id").references(() => campaigns.id),
    campaignSourceId: uuid("campaign_source_id").references(
      () => campaignSources.id,
    ),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    registeredAt: timestamp("registered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("registrations_event_participant_unique").on(
      t.eventId,
      t.participantId,
    ),
    index("registrations_org_event_idx").on(t.organisationId, t.eventId),
    index("registrations_org_participant_idx").on(
      t.organisationId,
      t.participantId,
    ),
    index("registrations_org_source_idx").on(
      t.organisationId,
      t.campaignSourceId,
    ),
  ],
);

/** Actual attendance: deduplicated check-ins, not registrations. */
export const eventAttendance = pgTable(
  "event_attendance",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** qr | organiser | csv_import */
    method: text("method"),
    verifiedByUserId: text("verified_by_user_id").references(() => users.id),
  },
  (t) => [
    uniqueIndex("event_attendance_unique").on(t.eventId, t.participantId),
    index("event_attendance_org_event_idx").on(t.organisationId, t.eventId),
  ],
);
