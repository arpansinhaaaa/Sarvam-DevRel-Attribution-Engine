import { NextResponse } from "next/server";
import { z } from "zod";
import { captureException } from "@/lib/error-tracking";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";
import { getRequestId } from "@/lib/request-id";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  message: z.string().trim().min(1).max(500),
  name: z.string().trim().max(120).optional(),
  stack: z.string().max(8_000).optional(),
  digest: z.string().max(120).optional(),
  path: z.string().max(500).optional(),
  source: z
    .enum(["error-boundary", "global-error", "window", "unhandled-rejection"])
    .optional(),
});

/**
 * Receives browser errors from the client error boundary. Public and
 * rate-limited because errors can happen on sign-in and registration pages.
 * The server logs the report and forwards it to Sentry when configured.
 */
export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  const limit = await checkRateLimit(`client-error:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    const retryAfter = Math.max(
      1,
      Math.ceil((limit.resetAt - Date.now()) / 1000),
    );
    return NextResponse.json(
      { error: "Too many error reports." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }
  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid error report." },
      { status: 400 },
    );
  }

  const error = new Error(parsed.data.message);
  error.name = parsed.data.name ?? "ClientError";
  if (parsed.data.stack) {
    error.stack = parsed.data.stack;
  }
  captureException(error, {
    platform: "browser",
    source: parsed.data.source ?? "error-boundary",
    path: parsed.data.path,
    digest: parsed.data.digest,
    requestId: getRequestId(request.headers),
    userAgent: request.headers.get("user-agent") ?? undefined,
  });
  return new NextResponse(null, { status: 204 });
}
