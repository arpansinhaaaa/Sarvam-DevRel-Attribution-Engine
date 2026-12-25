import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { organisations, participants, users } from "./identity";
import { integrations } from "./telemetry";

/**
 * Repositories linked through GitHub OAuth (or clearly labelled demo
 * mode). Repository activity is evidence of activity, never automatic
 * proof of project quality; a human reviewer decides.
 */
export const githubRepositories = pgTable(
  "github_repositories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organisationId: uuid("organisation_id")
      .notNull()
      .references(() => organisations.id, { onDelete: "cascade" }),
    integrationId: uuid("integration_id")
      .notNull()
      .references(() => integrations.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id").references(() => participants.id, {
      onDelete: "set null",
    }),
    githubRepoId: text("github_repo_id").notNull(),
    fullName: text("full_name").notNull(),
    htmlUrl: text("html_url"),
    description: text("description"),
    defaultBranch: text("default_branch"),
    isPrivate: boolean("is_private").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(false),
    linkedByUserId: text("linked_by_user_id").references(() => users.id),
    linkedAt: timestamp("linked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
  },
  (t) => [
    uniqueIndex("github_repositories_org_repo_unique").on(
      t.organisationId,
      t.githubRepoId,
    ),
    index("github_repositories_org_idx").on(t.organisationId, t.linkedAt),
  ],
);
