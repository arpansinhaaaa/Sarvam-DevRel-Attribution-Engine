/**
 * Shared demo seeding logic used by the CLI scripts and by workspace creation.
 *
 * Every seeded record is clearly labelled as demo data:
 * - emails use the reserved @demo.example domain
 * - the API usage integration is named "Demo API usage (seeded)"
 * - the GitHub integration is named "GitHub demo (seeded)" and repositories
 *   are marked is_demo = true
 * - canonical event metadata carries event_category = "seeded_demo"
 * - audit logs carry action "seed.demo_ambassador" or "seed.demo_programme"
 *
 * Idempotent: deterministic names, slugs and external event ids are checked
 * before insert, so re-running is safe.
 */

const DAY = 86_400_000;
const HOUR = 3_600_000;

const API_EVENT_NAMES = [
  "developer_account_created",
  "api_key_created",
  "first_api_call_succeeded",
  "api_call_succeeded",
  "repeated_api_usage",
  "developer_returned",
];

const CAMPAIGNS = [
  {
    key: "winter",
    name: "Winter Workshop Series",
    campaignType: "workshop_series",
    description: "Hands-on API workshops across Indian campuses.",
    objective: "Turn workshop attendees into first successful API calls.",
    status: "active",
    budgetAmount: "150000.00",
    conversionWindowDays: 30,
    startsDaysAgo: 90,
    endsDaysAgo: 10,
    targetGeography: "Karnataka, Maharashtra, Telangana",
    sources: [
      { key: "newsletter", label: "Campus newsletter", channel: "email" },
      { key: "linkedin", label: "LinkedIn post", channel: "linkedin" },
      { key: "whatsapp", label: "WhatsApp groups", channel: "whatsapp" },
    ],
  },
  {
    key: "sprint",
    name: "Campus Ambassador Sprint",
    campaignType: "ambassador_recruitment",
    description: "Ambassador-led meetups on campus.",
    objective: "Recruit and activate campus ambassadors.",
    status: "active",
    budgetAmount: "80000.00",
    conversionWindowDays: 30,
    startsDaysAgo: 120,
    endsDaysAgo: 5,
    targetGeography: "Maharashtra, Karnataka",
    sources: [
      { key: "clubs", label: "College clubs", channel: "community" },
      { key: "instagram", label: "Instagram", channel: "instagram" },
    ],
  },
  {
    key: "hackathon",
    name: "Hackathon Build Week",
    campaignType: "hackathon",
    description: "A week-long build sprint with API credits and mentors.",
    objective: "Turn hackathon teams into verified builders.",
    status: "completed",
    budgetAmount: "200000.00",
    conversionWindowDays: 60,
    startsDaysAgo: 150,
    endsDaysAgo: 20,
    targetGeography: "Telangana, Karnataka",
    sources: [
      { key: "discord", label: "Discord", channel: "discord" },
      { key: "community", label: "Dev community", channel: "community" },
    ],
  },
];

const EVENTS = [
  {
    key: "hackathon",
    campaignKey: "hackathon",
    name: "Build Week Hackathon — Hyderabad",
    eventType: "hackathon",
    format: "hybrid",
    city: "Hyderabad",
    college: "IIIT Hyderabad",
    venue: "IIIT Hyderabad campus",
    daysAgo: 130,
    durationMs: 2 * DAY,
    capacity: 200,
  },
  {
    key: "sprint",
    campaignKey: "sprint",
    name: "Campus Ambassador Meetup — Mumbai",
    eventType: "meetup",
    format: "offline",
    city: "Mumbai",
    college: "IIT Bombay",
    venue: "IIT Bombay campus",
    daysAgo: 100,
    durationMs: 3 * HOUR,
    capacity: 100,
  },
  {
    key: "winter",
    campaignKey: "winter",
    name: "Winter API Workshop — Bengaluru",
    eventType: "workshop",
    format: "offline",
    city: "Bengaluru",
    college: "Indian Institute of Science",
    venue: "IISc Bengaluru",
    daysAgo: 70,
    durationMs: 3 * HOUR,
    capacity: 120,
  },
];

const DEVELOPERS = [
  { key: "dev01", name: "Neha Kulkarni", eventKey: "hackathon", attendee: true, returns: [7, 30, 60, 90], project: "approved" },
  { key: "dev02", name: "Rahul Verma", eventKey: "hackathon", attendee: true, returns: [7, 30, 60], project: "approved" },
  { key: "dev03", name: "Priya Nair", eventKey: "hackathon", attendee: true, returns: [7, 30], project: null },
  { key: "dev04", name: "Karan Malhotra", eventKey: "hackathon", attendee: false, returns: [], project: null },
  { key: "dev05", name: "Sneha Reddy", eventKey: "sprint", attendee: true, returns: [7, 30, 60], project: "approved" },
  { key: "dev06", name: "Vikram Joshi", eventKey: "sprint", attendee: true, returns: [7, 30], project: null },
  { key: "dev07", name: "Anjali Desai", eventKey: "sprint", attendee: true, returns: [7], project: null },
  { key: "dev08", name: "Rohit Sharma", eventKey: "sprint", attendee: false, returns: [], project: null },
  { key: "dev09", name: "Pooja Iyer", eventKey: "winter", attendee: true, returns: [7, 30], project: "submitted" },
  { key: "dev10", name: "Aman Gupta", eventKey: "winter", attendee: true, returns: [7], project: null },
  { key: "dev11", name: "Divya Menon", eventKey: "winter", attendee: true, returns: [], project: null },
  { key: "dev12", name: "Siddharth Rao", eventKey: "winter", attendee: false, returns: [], project: null },
];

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

/**
 * Seeds the 20 labelled demo ambassadors into one organisation.
 * @param {import("./demo-seed").SqlExecutor} sql
 * @param {import("./demo-seed").SeedOrganisation} org
 */
export async function seedDemoAmbassadors(sql, org) {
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

  return { inserted, totals };
}

/**
 * Seeds the full demo programme into one organisation.
 * @param {import("./demo-seed").SqlExecutor} sql
 * @param {import("./demo-seed").SeedOrganisation} org
 */
export async function seedDemoProgramme(sql, org) {
  const now = Date.now();
  const orgSlug = org.slug;

  async function findOrCreateIntegration(orgId, provider, name, allowedEvents) {
    const [existing] = await sql`
      SELECT id FROM integrations
      WHERE organisation_id = ${orgId} AND provider = ${provider} AND name = ${name}
      LIMIT 1
    `;
    if (existing) return existing.id;
    const [inserted] = await sql`
      INSERT INTO integrations (organisation_id, provider, name, status, allowed_event_names)
      VALUES (${orgId}, ${provider}, ${name}, 'active', ${JSON.stringify(allowedEvents)}::jsonb)
      RETURNING id
    `;
    return inserted.id;
  }

  async function geoFor(city, college) {
    const [row] = await sql`
      SELECT s.id AS state_id, c.id AS city_id, col.id AS college_id
      FROM states_or_uts s
      JOIN cities c ON c.state_id = s.id AND c.name = ${city}
      JOIN colleges col ON col.name = ${college}
      LIMIT 1
    `;
    if (!row) {
      throw new Error(
        `Geography not found for ${city} / ${college}. Run npm run db:seed first.`,
      );
    }
    return row;
  }

  const [owner] = await sql`
    SELECT user_id FROM organisation_members
    WHERE organisation_id = ${org.id}
    ORDER BY CASE WHEN role = 'organisation_owner' THEN 0 ELSE 1 END, created_at
    LIMIT 1
  `;
  const ownerId = owner?.user_id ?? null;

  const apiIntegrationId = await findOrCreateIntegration(
    org.id,
    "demo_api",
    "Demo API usage (seeded)",
    API_EVENT_NAMES,
  );
  const githubIntegrationId = await findOrCreateIntegration(
    org.id,
    "github",
    "GitHub demo (seeded)",
    [
      "github_repository_linked",
      "github_commit_observed",
      "github_pull_request_observed",
      "github_release_observed",
    ],
  );

  const campaignByKey = new Map();
  const sourceByCampaignAndKey = new Map();
  for (const campaign of CAMPAIGNS) {
    let [row] = await sql`
      SELECT id FROM campaigns
      WHERE organisation_id = ${org.id} AND name = ${campaign.name}
      LIMIT 1
    `;
    if (!row) {
      [row] = await sql`
        INSERT INTO campaigns (
          organisation_id, name, campaign_type, description, objective,
          owner_id, starts_at, ends_at, target_geography, budget_amount,
          budget_currency, status, conversion_window_days
        )
        VALUES (
          ${org.id}, ${campaign.name}, ${campaign.campaignType},
          ${campaign.description}, ${campaign.objective}, ${ownerId},
          ${new Date(now - campaign.startsDaysAgo * DAY)},
          ${new Date(now - campaign.endsDaysAgo * DAY)},
          ${campaign.targetGeography}, ${campaign.budgetAmount}, 'INR',
          ${campaign.status}, ${campaign.conversionWindowDays}
        )
        RETURNING id
      `;
    }
    campaignByKey.set(campaign.key, row.id);

    for (const source of campaign.sources) {
      const slug = `demo-${orgSlug}-${campaign.key}-${source.key}`;
      let [src] = await sql`
        SELECT id FROM campaign_sources WHERE source_slug = ${slug} LIMIT 1
      `;
      if (!src) {
        [src] = await sql`
          INSERT INTO campaign_sources (
            organisation_id, campaign_id, label, channel, source_slug,
            destination_path, is_active
          )
          VALUES (
            ${org.id}, ${row.id}, ${source.label}, ${source.channel},
            ${slug}, '/register', true
          )
          RETURNING id
        `;
      }
      sourceByCampaignAndKey.set(`${campaign.key}:${source.key}`, {
        id: src.id,
        slug,
      });
    }
  }

  const ambassadors = await sql`
    SELECT id FROM ambassadors
    WHERE organisation_id = ${org.id} AND status = 'active'
    ORDER BY join_date NULLS LAST, created_at
    LIMIT 3
  `;

  const eventByKey = new Map();
  let eventIndex = 0;
  for (const event of EVENTS) {
    const geo = await geoFor(event.city, event.college);
    const computedStartsAt = new Date(now - event.daysAgo * DAY);
    const computedEndsAt = new Date(
      computedStartsAt.getTime() + event.durationMs,
    );
    let [row] = await sql`
      SELECT id, starts_at, ends_at FROM events
      WHERE organisation_id = ${org.id} AND name = ${event.name}
      LIMIT 1
    `;
    if (!row) {
      [row] = await sql`
        INSERT INTO events (
          organisation_id, name, event_type, description, objectives,
          campaign_id, state_id, city_id, college_id, venue, format,
          starts_at, ends_at, capacity, status, created_by_user_id
        )
        VALUES (
          ${org.id}, ${event.name}, ${event.eventType},
          ${`Seeded demo event for ${event.name}.`},
          ${"Connect developers to the API and track verified outcomes."},
          ${campaignByKey.get(event.campaignKey)}, ${geo.state_id},
          ${geo.city_id}, ${geo.college_id}, ${event.venue}, ${event.format},
          ${computedStartsAt}, ${computedEndsAt}, ${event.capacity}, 'completed',
          ${ownerId}
        )
        RETURNING id, starts_at, ends_at
      `;
    }
    const ambassadorId =
      ambassadors.length > 0
        ? ambassadors[eventIndex % ambassadors.length].id
        : null;
    eventIndex += 1;
    if (ambassadorId) {
      const [organiser] = await sql`
        SELECT id FROM event_organisers
        WHERE organisation_id = ${org.id} AND event_id = ${row.id}
          AND ambassador_id = ${ambassadorId}
          AND organiser_role = 'primary'
        LIMIT 1
      `;
      if (!organiser) {
        await sql`
          INSERT INTO event_organisers (
            organisation_id, event_id, ambassador_id, organiser_role
          )
          VALUES (${org.id}, ${row.id}, ${ambassadorId}, 'primary')
        `;
      }
    }
    eventByKey.set(event.key, {
      id: row.id,
      startsAt: new Date(row.starts_at),
      endsAt: new Date(row.ends_at),
      campaignKey: event.campaignKey,
      ambassadorId,
    });
  }

  let participantsInserted = 0;
  let eventsInserted = 0;
  let submissionsInserted = 0;
  let reposInserted = 0;
  let referralsInserted = 0;
  const participantIdByKey = new Map();

  for (let index = 0; index < DEVELOPERS.length; index += 1) {
    const dev = DEVELOPERS[index];
    const email = `${dev.name.toLowerCase().replace(/ /g, ".")}@demo.example`;
    let [participant] = await sql`
      SELECT id FROM participants
      WHERE organisation_id = ${org.id} AND email_protected = ${email}
      LIMIT 1
    `;
    if (!participant) {
      [participant] = await sql`
        INSERT INTO participants (organisation_id, display_name, email_protected)
        VALUES (${org.id}, ${dev.name}, ${email})
        RETURNING id
      `;
      participantsInserted += 1;
    }
    participantIdByKey.set(dev.key, participant.id);

    const event = eventByKey.get(dev.eventKey);
    const campaignId = campaignByKey.get(event.campaignKey);
    const campaignDef = CAMPAIGNS.find((c) => c.key === event.campaignKey);
    const sourceKey =
      campaignDef.sources[index % campaignDef.sources.length].key;
    const source = sourceByCampaignAndKey.get(
      `${event.campaignKey}:${sourceKey}`,
    );
    const registeredAt = new Date(event.startsAt.getTime() - 7 * DAY);

    const [consent] = await sql`
      SELECT id FROM consents
      WHERE organisation_id = ${org.id} AND participant_id = ${participant.id}
        AND consent_type = 'developer_registration'
      LIMIT 1
    `;
    if (!consent) {
      await sql`
        INSERT INTO consents (
          organisation_id, participant_id, consent_type, status,
          policy_version, captured_at, source
        )
        VALUES (
          ${org.id}, ${participant.id}, 'developer_registration', 'granted',
          '2026-12-26', ${registeredAt}, 'seeded_demo'
        )
      `;
    }

    const [registration] = await sql`
      SELECT id FROM registrations
      WHERE event_id = ${event.id} AND participant_id = ${participant.id}
      LIMIT 1
    `;
    if (!registration) {
      await sql`
        INSERT INTO registrations (
          organisation_id, event_id, campaign_id, campaign_source_id,
          participant_id, registered_at
        )
        VALUES (
          ${org.id}, ${event.id}, ${campaignId}, ${source.id},
          ${participant.id}, ${registeredAt}
        )
      `;
    }

    if (dev.attendee) {
      const [attendance] = await sql`
        SELECT id FROM event_attendance
        WHERE event_id = ${event.id} AND participant_id = ${participant.id}
        LIMIT 1
      `;
      if (!attendance) {
        await sql`
          INSERT INTO event_attendance (
            organisation_id, event_id, participant_id, checked_in_at,
            method, verified_by_user_id
          )
          VALUES (
            ${org.id}, ${event.id}, ${participant.id},
            ${new Date(event.startsAt.getTime() + HOUR)}, 'organiser',
            ${ownerId}
          )
        `;
      }
    }

    async function insertEvent(
      eventName,
      occurredAt,
      sourceType,
      verificationStatus,
      metadata,
      integrationId = null,
    ) {
      const externalEventId = `demo-${orgSlug}-${dev.key}-${eventName}-${occurredAt.getTime()}`;
      const [existing] = await sql`
        SELECT id FROM canonical_events
        WHERE organisation_id = ${org.id}
          AND external_event_id = ${externalEventId}
        LIMIT 1
      `;
      if (existing) return 0;
      await sql`
        INSERT INTO canonical_events (
          organisation_id, external_event_id, event_name, ambassador_id,
          campaign_id, campaign_source_id, participant_id, integration_id,
          source_type, verification_status, occurred_at, metadata
        )
        VALUES (
          ${org.id}, ${externalEventId}, ${eventName}, ${event.ambassadorId},
          ${campaignId}, ${source.id}, ${participant.id}, ${integrationId},
          ${sourceType}, ${verificationStatus}, ${occurredAt},
          ${JSON.stringify(metadata)}::jsonb
        )
      `;
      return 1;
    }

    eventsInserted += await insertEvent(
      "landing_page_visit",
      new Date(registeredAt.getTime() - DAY),
      "native",
      "observed",
      {
        source_slug: source.slug,
        environment: "demo",
        event_category: "seeded_demo",
      },
    );
    eventsInserted += await insertEvent(
      "registration_completed",
      registeredAt,
      "native",
      "observed",
      {
        source_slug: source.slug,
        environment: "production",
        event_category: "seeded_demo",
      },
    );

    if (dev.attendee) {
      const base = event.startsAt.getTime();
      const apiMeta = {
        event_category: "seeded_demo",
        integration_provider: "demo_api",
        environment: "demo",
      };
      eventsInserted += await insertEvent(
        "developer_account_created",
        new Date(base + 1 * DAY),
        "integration",
        "integration_verified",
        apiMeta,
        apiIntegrationId,
      );
      eventsInserted += await insertEvent(
        "api_key_created",
        new Date(base + 2 * DAY),
        "integration",
        "integration_verified",
        apiMeta,
        apiIntegrationId,
      );
      eventsInserted += await insertEvent(
        "first_api_call_succeeded",
        new Date(base + 3 * DAY),
        "integration",
        "integration_verified",
        apiMeta,
        apiIntegrationId,
      );
      eventsInserted += await insertEvent(
        "api_call_succeeded",
        new Date(base + 4 * DAY),
        "integration",
        "integration_verified",
        apiMeta,
        apiIntegrationId,
      );
      eventsInserted += await insertEvent(
        "repeated_api_usage",
        new Date(base + 5 * DAY),
        "integration",
        "integration_verified",
        apiMeta,
        apiIntegrationId,
      );
      for (const days of dev.returns) {
        const returnedAt = new Date(base + days * DAY);
        if (returnedAt.getTime() < now - DAY) {
          eventsInserted += await insertEvent(
            "api_call_succeeded",
            returnedAt,
            "integration",
            "integration_verified",
            apiMeta,
            apiIntegrationId,
          );
          eventsInserted += await insertEvent(
            "developer_returned",
            returnedAt,
            "integration",
            "integration_verified",
            apiMeta,
            apiIntegrationId,
          );
        }
      }
    }

    if (dev.project) {
      const description = "Seeded demo project (labelled demo data)";
      const submittedAt = new Date(event.startsAt.getTime() + 10 * DAY);
      const repoUrl = `https://github.com/demo-org/${orgSlug}-${dev.key}`;
      const demoUrl = `https://${dev.key}.demo.example`;
      let [submission] = await sql`
        SELECT id FROM project_submissions
        WHERE organisation_id = ${org.id} AND participant_id = ${participant.id}
          AND description = ${description}
        LIMIT 1
      `;
      if (!submission) {
        [submission] = await sql`
          INSERT INTO project_submissions (
            organisation_id, participant_id, campaign_id, event_id,
            repository_url, demo_url, description, status, submitted_at
          )
          VALUES (
            ${org.id}, ${participant.id}, ${campaignId}, ${event.id},
            ${repoUrl}, ${demoUrl}, ${description},
            ${dev.project === "approved" ? "approved" : "submitted"},
            ${submittedAt}
          )
          RETURNING id
        `;
        submissionsInserted += 1;
      }
      eventsInserted += await insertEvent(
        "project_submitted",
        submittedAt,
        "native",
        "observed",
        {
          project: submission.id,
          project_id: submission.id,
          environment: "production",
          event_category: "seeded_demo",
        },
      );
      if (dev.project === "approved") {
        const [review] = await sql`
          SELECT id FROM project_reviews
          WHERE organisation_id = ${org.id}
            AND submission_id = ${submission.id}
            AND decision = 'approve'
          LIMIT 1
        `;
        if (!review) {
          await sql`
            INSERT INTO project_reviews (
              organisation_id, submission_id, reviewer_user_id, decision, reason
            )
            VALUES (
              ${org.id}, ${submission.id}, ${ownerId}, 'approve',
              'Seeded demo review (labelled demo data)'
            )
          `;
        }
        eventsInserted += await insertEvent(
          "project_verified",
          new Date(submittedAt.getTime() + 3 * DAY),
          "admin",
          "admin_verified",
          {
            project: submission.id,
            project_id: submission.id,
            environment: "production",
            event_category: "seeded_demo",
          },
        );
      }
    }

    if (dev.project === "approved") {
      const repoId = `demo-${orgSlug}-${dev.key}`;
      const fullName = `demo-org/${orgSlug}-${dev.key}`;
      const [repo] = await sql`
        SELECT id FROM github_repositories
        WHERE organisation_id = ${org.id} AND github_repo_id = ${repoId}
        LIMIT 1
      `;
      if (!repo) {
        await sql`
          INSERT INTO github_repositories (
            organisation_id, integration_id, participant_id, github_repo_id,
            full_name, html_url, description, default_branch, is_private,
            is_demo, linked_by_user_id, linked_at, last_synced_at, metadata
          )
          VALUES (
            ${org.id}, ${githubIntegrationId}, ${participant.id}, ${repoId},
            ${fullName}, ${`https://github.com/${fullName}`},
            'Seeded demo repository (labelled demo data)', 'main', false,
            true, ${ownerId}, ${new Date(event.startsAt.getTime() + 6 * DAY)},
            ${new Date(event.startsAt.getTime() + 6 * DAY)},
            ${JSON.stringify({ seeded_demo: true })}::jsonb
          )
        `;
        reposInserted += 1;
      }
      eventsInserted += await insertEvent(
        "github_repository_linked",
        new Date(event.startsAt.getTime() + 6 * DAY),
        "simulated",
        "simulated",
        {
          repository: fullName,
          provider: "github",
          test: true,
          event_category: "seeded_demo",
          environment: "demo",
        },
      );
    }
  }

  await sql`
    UPDATE integrations SET last_event_at = ${new Date(now - DAY)}
    WHERE id = ${apiIntegrationId}
  `;

  // Referral examples: two ambassador referrals, one tracked link and one
  // developer-to-developer declared referral. Idempotent by referred developer.
  const referralExamples = [
    {
      referredKey: "dev01",
      referrerAmbassadorId: ambassadors[0]?.id ?? null,
      referrerParticipantId: null,
      method: "referral_code",
      referralCode: ambassadors[0]?.id ?? null,
    },
    {
      referredKey: "dev02",
      referrerAmbassadorId: ambassadors[0]?.id ?? null,
      referrerParticipantId: null,
      method: "referral_code",
      referralCode: ambassadors[0]?.id ?? null,
    },
    {
      referredKey: "dev05",
      referrerAmbassadorId: ambassadors[1]?.id ?? null,
      referrerParticipantId: null,
      method: "tracked_link",
      referralCode: null,
    },
    {
      referredKey: "dev03",
      referrerAmbassadorId: null,
      referrerParticipantId: participantIdByKey.get("dev01") ?? null,
      method: "declared",
      referralCode: null,
    },
    {
      referredKey: "dev06",
      referrerAmbassadorId: null,
      referrerParticipantId: participantIdByKey.get("dev02") ?? null,
      method: "referral_code",
      referralCode: participantIdByKey.get("dev02") ?? null,
    },
  ];
  for (const example of referralExamples) {
    const referredParticipantId = participantIdByKey.get(example.referredKey);
    if (!referredParticipantId) continue;
    if (!example.referrerAmbassadorId && !example.referrerParticipantId) continue;
    const [existingReferral] = await sql`
      SELECT id FROM referral_relationships
      WHERE organisation_id = ${org.id}
        AND referred_participant_id = ${referredParticipantId}
      LIMIT 1
    `;
    if (!existingReferral) {
      await sql`
        INSERT INTO referral_relationships (
          organisation_id, referred_participant_id, referrer_ambassador_id,
          referrer_participant_id, method, referral_code
        )
        VALUES (
          ${org.id}, ${referredParticipantId}, ${example.referrerAmbassadorId},
          ${example.referrerParticipantId}, ${example.method},
          ${example.referralCode}
        )
      `;
      referralsInserted += 1;
    }
  }

  const [existingAudit] = await sql`
    SELECT id FROM audit_logs
    WHERE organisation_id = ${org.id} AND action = 'seed.demo_programme'
    LIMIT 1
  `;
  if (!existingAudit) {
    await sql`
      INSERT INTO audit_logs (
        organisation_id, actor_user_id, action, resource_type, resource_id,
        metadata
      )
      VALUES (
        ${org.id}, ${ownerId}, 'seed.demo_programme', 'organisation',
        ${org.id},
        ${JSON.stringify({
          seeded: true,
          campaigns: CAMPAIGNS.length,
          developers: DEVELOPERS.length,
        })}::jsonb
      )
    `;
  }

  return {
    campaigns: CAMPAIGNS.length,
    participantsInserted,
    eventsInserted,
    submissionsInserted,
    reposInserted,
    referralsInserted,
  };
}

/**
 * Seeds ambassadors first, then the programme that references them.
 * @param {import("./demo-seed").SqlExecutor} sql
 * @param {import("./demo-seed").SeedOrganisation} org
 */
export async function seedDemoWorkspace(sql, org) {
  const ambassadors = await seedDemoAmbassadors(sql, org);
  const programme = await seedDemoProgramme(sql, org);
  return { ambassadors, programme };
}
