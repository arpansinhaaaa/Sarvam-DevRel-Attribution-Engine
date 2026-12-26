import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/db";
import { APP_VERSION } from "@/lib/version";

export const dynamic = "force-dynamic";

/**
 * Public health endpoint for uptime monitors and deployment checks.
 * Reports database connectivity, version and uptime without leaking
 * connection details. Returns 503 when the database is unreachable.
 */
export async function GET() {
  const database = await checkDatabaseHealth();
  const body = {
    status: database.ok ? "ok" : "degraded",
    version: APP_VERSION,
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    checks: {
      database: {
        ok: database.ok,
        latencyMs: database.latencyMs,
        ...(database.ok ? {} : { error: "Database unavailable" }),
      },
    },
  };
  return NextResponse.json(body, {
    status: database.ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
