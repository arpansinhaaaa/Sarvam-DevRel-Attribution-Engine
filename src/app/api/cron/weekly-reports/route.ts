import { NextResponse } from "next/server";
import { runWeeklyReportsCron } from "@/db/services/cron";
import {
  cronUnauthorizedResponse,
  isAuthorizedCronRequest,
} from "@/lib/cron-auth";
import { recordCronFailure, recordCronSuccess } from "@/lib/cron-run";
import { captureException } from "@/lib/error-tracking";
import { getRequestId } from "@/lib/request-id";

export const dynamic = "force-dynamic";

/**
 * Weekly scheduled job. Builds the grounded weekly report for every
 * organisation. Delivery is added separately; the response carries the
 * summaries so the run is observable from the scheduler logs.
 */
export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return cronUnauthorizedResponse();
  }
  const startedAt = new Date();
  try {
    const result = await runWeeklyReportsCron();
    await recordCronSuccess("weekly-reports", startedAt, {
      organisations: result.organisations,
      reports: result.reports.length,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    await recordCronFailure("weekly-reports", startedAt, error);
    captureException(error, {
      route: "GET /api/cron/weekly-reports",
      requestId: getRequestId(request.headers),
    });
    return NextResponse.json(
      { ok: false, error: "Weekly reports cron failed." },
      { status: 500 },
    );
  }
}
