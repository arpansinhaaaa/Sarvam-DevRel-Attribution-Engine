import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Shared secret for scheduled jobs. Vercel Cron sends
 * `Authorization: Bearer <CRON_SECRET>` when the variable is configured.
 */
export function getCronSecret(): string | null {
  const secret = process.env.CRON_SECRET;
  return secret && secret.length > 0 ? secret : null;
}

function safeEqual(a: string, b: string): boolean {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  if (aBuffer.length !== bBuffer.length) return false;
  return timingSafeEqual(aBuffer, bBuffer);
}

export function isAuthorizedCronRequest(request: Request): boolean {
  const secret = getCronSecret();
  if (!secret) return false;
  const header = request.headers.get("authorization");
  if (!header) return false;
  return safeEqual(header, `Bearer ${secret}`);
}

export function cronUnauthorizedResponse(): NextResponse {
  if (!getCronSecret()) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503 },
    );
  }
  return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
}
