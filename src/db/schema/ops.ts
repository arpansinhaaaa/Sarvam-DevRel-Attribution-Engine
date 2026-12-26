import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, users } from "./identity";
import { ambassadors } from "./ambassadors";

export const importStatus = pgEnum("import_status", [
  "processing",
  "completed",
  "failed",
]);

/**
 * CSV import batches. Imported data retains imported provenance and is
 * never silently converted into verified live events.
 */
export const importBatches = pgTable(
  "import_batches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    importType: text("import_type").notNull(),
    filename: text("filename").notNull(),
    status: importStatus("status").notNull().default("processing"),
    importedCount: integer("imported_count").notNull().default(0),
    rejectedCount: integer("rejected_count").notNull().default(0),
    createdByUserId: text("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("import_batches_org_idx").on(t.organisationId, t.createdAt)],
);

/**
 * Audit log for sensitive changes: ambassador status changes, event
 * approvals, score configuration changes, imports and manual metric
 * adjustments.
 */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => users.id),
    actorAmbassadorId: uuid("actor_ambassador_id").references(
      () => ambassadors.id,
    ),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("audit_logs_org_created_idx").on(t.organisationId, t.createdAt),
    index("audit_logs_org_resource_idx").on(
      t.organisationId,
      t.resourceType,
      t.resourceId,
    ),
  ],
);

/** In-app notification centre. No external email unless configured and enabled. */
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id),
    ambassadorId: uuid("ambassador_id").references(() => ambassadors.id),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("notifications_org_user_idx").on(
      t.organisationId,
      t.userId,
      t.createdAt,
    ),
    index("notifications_org_ambassador_idx").on(
      t.organisationId,
      t.ambassadorId,
      t.createdAt,
    ),
  ],
);

/**
 * Immutable record of data deletions and anonymisation. Deliberately has no
 * foreign keys so the record survives organisation deletion and user removal.
 */
export const deletionAuditLogs = pgTable(
  "deletion_audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id").notNull(),
    organisationName: text("organisation_name"),
    actorUserId: text("actor_user_id"),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("deletion_audit_logs_org_created_idx").on(
      t.organisationId,
      t.createdAt,
    ),
    index("deletion_audit_logs_action_idx").on(t.action),
  ],
);
