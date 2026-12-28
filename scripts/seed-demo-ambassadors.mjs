/**
 * Seeds demo ambassador records into existing organisations so the
 * directory shows a realistic programme immediately.
 *
 * Every record is clearly labelled: status history and audit logs carry
 * the reason "Seeded demo data", emails use the reserved @demo.example
 * domain, and no record pretends to be a real person.
 *
 * Idempotent: each insert uses a NOT EXISTS guard on
 * (organisation_id, display_name), so re-running is safe.
 *
 * Usage: npm run db:seed-demo -- "Your organisation name"
 *        npm run db:seed-demo -- --all
 */
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { seedDemoAmbassadors } from "../src/db/demo-seed.mjs";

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
    'Usage: npm run db:seed-demo -- "Your organisation name" (or --all)',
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
  const [{ cities }] = await sql`SELECT count(*)::int AS cities FROM cities`;
  const [{ colleges }] =
    await sql`SELECT count(*)::int AS colleges FROM colleges`;
  if (states === 0 || cities === 0 || colleges === 0) {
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
    const summary = await seedDemoAmbassadors(sql, org);
    console.log(`Organisation: ${org.name} (slug ${org.slug})`);
    console.log(`Demo ambassadors inserted this run: ${summary.inserted}`);
    console.log(
      `Directory now: total ${summary.totals.total}` +
        `, active ${summary.totals.active ?? 0}` +
        `, pending ${summary.totals.pending ?? 0}` +
        `, inactive ${summary.totals.inactive ?? 0}` +
        `, suspended ${summary.totals.suspended ?? 0}` +
        `.`,
    );
    console.log(
      "Every seeded record is labelled 'Seeded demo data' in status history and audit logs.",
    );
  }
} finally {
  await sql.end({ timeout: 5 });
}
