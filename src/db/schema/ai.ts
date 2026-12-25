import {
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, users } from "./identity";

/**
 * Per-organisation AI model choice. The Settings model picker writes here;
 * the event review agent and future Copilot read it. Model IDs are
 * validated against the Sarvam registry before saving.
 */
export const organisationAiSettings = pgTable(
  "organisation_ai_settings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    primaryChatModel: text("primary_chat_model")
      .notNull()
      .default("sarvam-105b"),
    fallbackChatModel: text("fallback_chat_model")
      .notNull()
      .default("glm5.3-flash"),
    updatedByUserId: text("updated_by_user_id").references(() => users.id),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("organisation_ai_settings_org_unique").on(t.organisationId),
  ],
);
