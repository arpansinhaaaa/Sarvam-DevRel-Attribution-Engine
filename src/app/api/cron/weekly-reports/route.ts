import { NextResponse } from "next/server";
import { runWeeklyReportsCron } from "@/db/services/cron";
import {
  cronUnauthorizedResponse,
  isAuthorizedCronRequest,
} from "@/lib/cron-auth";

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
  try {
    const result = await runWeeklyReportsCron();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("Weekly reports cron failed", error);
    return NextResponse.json(
      { ok: false, error: "Weekly reports cron failed." },
      { status: 500 },
    );
  }
}
