import { NextResponse } from "next/server";
import { getPublicStatus } from "@/db/services/status";
import { enforceRateLimit } from "@/lib/rate-limit-http";

export const dynamic = "force-dynamic";

/** Public status endpoint for monitors and the /status page. */
export async function GET(request: Request) {
  const limited = await enforceRateLimit(
    `status:${request.headers.get("x-forwarded-for") ?? "anonymous"}`,
    120,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;

  const status = await getPublicStatus();
  return NextResponse.json(status, {
    status: status.status === "outage" ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
