import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { organisations } from "@/db/schema";
import { getHubOverview, getRetentionCohorts } from "@/db/services/hub";
import { buildWeeklyReport } from "@/lib/cowork";
import { canExportData } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  organisationId: z.string().uuid(),
  windowDays: z.coerce.number().int().min(1).max(90).default(7),
});

/**
 * Weekly report export for the Sarvam CoWork weekly report agent.
 * Returns grounded JSON only; the CoWork agent drafts the narrative for
 * human review.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    organisationId: url.searchParams.get("organisationId") ?? undefined,
    windowDays: url.searchParams.get("windowDays") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query." }, { status: 400 });
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canExportData(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot export reports." },
      { status: 403 },
    );
  }

  const to = new Date();
  const from = new Date(to.getTime() - parsed.data.windowDays * 86_400_000);
  const db = getDb();
  const [overview, retention, organisationRow] = await Promise.all([
    getHubOverview({
      organisationId: parsed.data.organisationId,
      from,
      to,
    }),
    getRetentionCohorts({
      organisationId: parsed.data.organisationId,
      from,
      to,
    }),
    db
      .select({ name: organisations.name })
      .from(organisations)
      .where(eq(organisations.id, parsed.data.organisationId))
      .limit(1),
  ]);

  const report = buildWeeklyReport({
    organisationName: organisationRow[0]?.name ?? "Organisation",
    period: {
      from: from.toISOString(),
      to: to.toISOString(),
      label: `Last ${parsed.data.windowDays} days`,
    },
    totals: overview.metrics.totals,
    telemetryConnected: overview.metrics.telemetryConnected,
    topAmbassadors: overview.topAmbassadors.map((ambassador) => ({
      displayName: ambassador.displayName,
      score: ambassador.score,
      evidenceCoverage: ambassador.evidenceCoverage,
      events: ambassador.events,
      registrations: ambassador.registrations,
      attendance: ambassador.attendance,
      verifiedApiActivations: ambassador.verifiedApiActivations,
    })),
    retention,
  });

  return NextResponse.json(report);
}
