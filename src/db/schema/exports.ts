import {
  boolean,
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, users } from "./identity";

export const exportFrequency = pgEnum("export_frequency", [
  "daily",
  "weekly",
  "monthly",
]);

export const exportFormat = pgEnum("export_format", ["csv", "json"]);

/**
 * Recurring exports. A cron job builds each due export and emails it to the
 * configured recipients as an attachment. Recipients are explicit email
 * addresses so exports never leak to uninvited inboxes.
 */
export const scheduledExports = pgTable(
  "scheduled_exports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    dataset: text("dataset").notNull(),
    format: exportFormat("format").notNull().default("csv"),
    frequency: exportFrequency("frequency").notNull().default("weekly"),
    recipients: jsonb("recipients").$type<string[]>().notNull().default([]),
    enabled: boolean("enabled").notNull().default(true),
    lastRunAt: timestamp("last_run_at", { withTimezone: true }),
    nextRunAt: timestamp("next_run_at", { withTimezone: true }).notNull(),
    createdByUserId: text("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("scheduled_exports_org_idx").on(t.organisationId),
    index("scheduled_exports_due_idx").on(t.enabled, t.nextRunAt),
  ],
);
