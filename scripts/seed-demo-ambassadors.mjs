/**
 * Seeds demo ambassador records into an existing organisation so the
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
 */
import { readFileSync } from "node:fs";
import postgres from "postgres";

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

/**
 * Demo programme members. Names are fictional; cities and colleges match
 * the real geography rows seeded by scripts/seed-geography.mjs.
 */
const DEMO_AMBASSADORS = [
  { name: "Aarav Sharma", city: "Bengaluru", college: "Indian Institute of Science", affiliation: "Computer Science", status: "active", daysAgo: 220 },
  { name: "Diya Patel", city: "Mumbai", college: "IIT Bombay", affiliation: "Electrical Engineering", status: "active", daysAgo: 205 },
  { name: "Arjun Mehta", city: "New Delhi", college: "IIT Delhi", affiliation: "Computer Science", status: "active", daysAgo: 190 },
  { name: "Ananya Iyer", city: "Chennai", college: "IIT Madras", affiliation: "Data Science", status: "active", daysAgo: 175 },
  { name: "Kabir Singh", city: "Kanpur", college: "IIT Kanpur", affiliation: "Mechanical Engineering", status: "active", daysAgo: 160 },
  { name: "Ishita Rao", city: "Hyderabad", college: "IIIT Hyderabad", affiliation: "Computer Science", status: "active", daysAgo: 150 },
  { name: "Vihaan Nair", city: "Kochi", college: "Cochin University of Science and Technology", affiliation: "Information Technology", status: "active", daysAgo: 140 },
  { name: "Sara Khan", city: "Lucknow", college: "Indian Institute of Information Technology Lucknow", affiliation: "Computer Science", status: "active", daysAgo: 130 },
  { name: "Rohan Deshpande", city: "Pune", college: "COEP Technological University", affiliation: "Information Technology", status: "active", daysAgo: 120 },
  { name: "Meera Krishnan", city: "Warangal", college: "National Institute of Technology Warangal", affiliation: "Electronics", status: "active", daysAgo: 110 },
  { name: "Tara Bose", city: "Kolkata", college: "Jadavpur University", affiliation: "Computer Science", status: "active", daysAgo: 100 },
  { name: "Zoya Ali", city: "Bhopal", college: "Maulana Azad National Institute of Technology", affiliation: "Information Technology", status: "active", daysAgo: 90 },
  { name: "Riya Chatterjee", city: "Guwahati", college: "IIT Guwahati", affiliation: "Computer Science", status: "active", daysAgo: 75 },
  { name: "Nandini Menon", city: "Thiruvananthapuram", college: "College of Engineering Trivandrum", affiliation: "Computer Science", status: "active", daysAgo: 60 },
  { name: "Om Prakash", city: "Ranchi", college: "Birla Institute of Technology Mesra", affiliation: "Information Technology", status: "active", daysAgo: 45 },
  { name: "Sanya Gupta", city: "Gandhinagar", college: "IIT Gandhinagar", affiliation: "Computer Science", status: "active", daysAgo: 30 },
  { name: "Aditya Verma", city: "Patna", college: "IIT Patna", affiliation: "Computer Science", status: "pending", daysAgo: 8 },
  { name: "Nikhil Reddy", city: "Tirupati", college: "IIT Tirupati", affiliation: "Computer Science", status: "pending", daysAgo: 4 },
  { name: "Yash Kulkarni", city: "Nagpur", college: "Visvesvaraya National Institute of Technology", affiliation: "Electronics", status: "inactive", daysAgo: 160 },
  { name: "Dev Malhotra", city: "Chandigarh", college: "Punjab Engineering College", affiliation: "Computer Science", status: "suspended", daysAgo: 120 },
];

const organisationName = process.argv[2];
if (!organisationName) {
  console.error('Usage: npm run db:seed-demo -- "Your organisation name"');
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

  const [org] = await sql`
    SELECT id, slug, name FROM organisations
    WHERE lower(name) = lower(${organisationName})
    LIMIT 1
  `;
  if (!org) {
    throw new Error(
      `No organisation named "${organisationName}" exists yet. Create it through /signup first.`,
    );
  }

  let inserted = 0;
  for (const person of DEMO_AMBASSADORS) {
    const joinDate =
      person.status === "pending"
        ? null
        : new Date(Date.now() - person.daysAgo * 86_400_000);
    const email = `${person.name.toLowerCase().replace(/ /g, ".")}@demo.example`;

    const rows = await sql`
      INSERT INTO ambassadors (
        organisation_id, display_name, email_protected,
        state_id, city_id, college_id,
        affiliation, join_date, status
      )
      SELECT ${org.id}, ${person.name}, ${email},
             s.id, c.id, col.id,
             ${person.affiliation}, ${joinDate}, ${person.status}
      FROM states_or_uts s
      JOIN cities c ON c.state_id = s.id AND c.name = ${person.city}
      JOIN colleges col ON col.name = ${person.college}
      WHERE NOT EXISTS (
        SELECT 1 FROM ambassadors a
        WHERE a.organisation_id = ${org.id}
          AND a.display_name = ${person.name}
      )
      RETURNING id
    `;

    const ambassador = rows[0];
    if (!ambassador) {
      continue;
    }
    inserted += 1;

    await sql`
      INSERT INTO ambassador_status_history (
        organisation_id, ambassador_id, from_status, to_status, reason
      )
      VALUES (${org.id}, ${ambassador.id}, NULL, ${person.status}, 'Seeded demo data')
    `;

    await sql`
      INSERT INTO audit_logs (
        organisation_id, action, resource_type, resource_id, metadata
      )
      VALUES (
        ${org.id}, 'seed.demo_ambassador', 'ambassador', ${ambassador.id},
        ${JSON.stringify({ seed: "demo", displayName: person.name })}::jsonb
      )
    `;
  }

  const statusRows = await sql`
    SELECT status, count(*)::int AS total
    FROM ambassadors
    WHERE organisation_id = ${org.id}
    GROUP BY status
  `;
  const totals = { total: 0 };
  for (const row of statusRows) {
    totals[row.status] = row.total;
    totals.total += row.total;
  }

  console.log(`Organisation: ${org.name} (slug ${org.slug})`);
  console.log(`Demo ambassadors inserted this run: ${inserted}`);
  console.log(
    `Directory now: total ${totals.total}` +
      `, active ${totals.active ?? 0}` +
      `, pending ${totals.pending ?? 0}` +
      `, inactive ${totals.inactive ?? 0}` +
      `, suspended ${totals.suspended ?? 0}` +
      `.`,
  );
  console.log(
    "Every seeded record is labelled 'Seeded demo data' in status history and audit logs.",
  );
} finally {
  await sql.end({ timeout: 5 });
}
