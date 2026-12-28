/**
 * Seeds a complete, repeatable demo programme into existing organisations:
 * three campaigns, campaign sources, events, demo developers, registrations,
 * attendance, verified API usage events, GitHub demo repositories, project
 * submissions and reviews, and retention examples.
 *
 * Every seeded record is clearly labelled as demo data:
 * - emails use the reserved @demo.example domain
 * - the API usage integration is named "Demo API usage (seeded)"
 * - the GitHub integration is named "GitHub demo (seeded)" and repositories
 *   are marked is_demo = true
 * - canonical event metadata carries event_category = "seeded_demo"
 * - audit logs carry action "seed.demo_programme"
 *
 * Idempotent: deterministic names, slugs and external event ids are checked
 * before insert, so re-running is safe.
 *
 * Usage:
 *   npm run db:seed-programme -- "Your organisation name"
 *   npm run db:seed-programme -- --all
 */
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { seedDemoProgramme } from "../src/db/demo-seed.mjs";

function loadDatabaseUrl() {
  if (process.env.DATABASE_URL) {
    return process.env.DATABASE_URL;
  }
  const raw = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const match = raw.match(/^DATABASE_URL=(.*)$/m);
  if (!match) {
    throw new Error("DATABASE_URL not found in .env.local");
  }
  return match[1].trim().replace(/^["']|["']$/g, "");
}

const usage = process.argv[2];
if (!usage) {
  console.error(
    'Usage: npm run db:seed-programme -- "Your organisation name" (or --all)',
  );
  process.exit(1);
}

const url = loadDatabaseUrl();
const sql = postgres(url, {
  max: 1,
  ...(url.includes("sslmode=require") ? { ssl: "require" } : {}),
});

try {
  const [{ states }] =
    await sql`SELECT count(*)::int AS states FROM states_or_uts`;
  if (states === 0) {
    throw new Error("Reference geography is empty. Run npm run db:seed first.");
  }

  const orgs =
    usage === "--all"
      ? await sql`SELECT id, slug, name FROM organisations ORDER BY created_at`
      : await sql`
          SELECT id, slug, name FROM organisations
          WHERE lower(name) = lower(${usage})
          LIMIT 1
        `;
  if (orgs.length === 0) {
    throw new Error(
      `No organisation named "${usage}" exists yet. Create it through /signup first.`,
    );
  }

  for (const org of orgs) {
    const summary = await seedDemoProgramme(sql, org);
    console.log(
      `Organisation: ${org.name} (slug ${org.slug}) · campaigns ${summary.campaigns} · new developers ${summary.participantsInserted} · new events ${summary.eventsInserted} · new submissions ${summary.submissionsInserted} · new repositories ${summary.reposInserted} · new referrals ${summary.referralsInserted}`,
    );
  }
  console.log(
    "Every seeded record is labelled as demo data (seeded_demo metadata, @demo.example emails, seeded integrations and audit logs).",
  );
} finally {
  await sql.end({ timeout: 5 });
}
