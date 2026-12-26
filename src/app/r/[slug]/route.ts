import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { visitors } from "@/db/schema";
import { getCampaignSourceBySlug } from "@/db/services/campaigns";
import { ingestCanonicalEvent } from "@/db/services/telemetry";
import { isSafeRedirectPath } from "@/lib/campaigns";
import { logger } from "@/lib/logger";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";
import { getRequestId } from "@/lib/request-id";
import { generateOpaqueToken } from "@/lib/slugs";
import { generateEventId } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

const VISITOR_COOKIE = "devrel_vid";

/**
 * Public tracking link. Records a first-party landing-page visit through
 * the canonical event pipeline, sets a pseudonymous visitor cookie and
 * redirects to an allow-listed relative destination. A visit is never
 * counted as API adoption.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const source = await getCampaignSourceBySlug(slug);
  if (!source) {
    return new NextResponse("Tracking link not found.", { status: 404 });
  }

  const destination =
    source.destinationPath && isSafeRedirectPath(source.destinationPath)
      ? source.destinationPath
      : "/";
  const response = NextResponse.redirect(
    new URL(destination, request.url),
    302,
  );

  if (!source.isActive || source.campaignStatus === "archived") {
    return response;
  }

  const ip = clientIpFromHeaders(request.headers);
  const limit = await checkRateLimit(`track:${ip}`, 120, 60_000);
  if (!limit.allowed) {
    return response;
  }

  try {
    const cookieHeader = request.headers.get("cookie") ?? "";
    const match = cookieHeader.match(
      new RegExp(`(?:^|; )${VISITOR_COOKIE}=([^;]+)`),
    );
    let anonymousId = match ? decodeURIComponent(match[1]) : null;
    if (!anonymousId) {
      anonymousId = generateOpaqueToken(16);
      response.cookies.set(VISITOR_COOKIE, anonymousId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
      });
    }

    const db = getDb();
    await db
      .insert(visitors)
      .values({
        organisationId: source.organisationId,
        anonymousId,
      })
      .onConflictDoUpdate({
        target: [visitors.organisationId, visitors.anonymousId],
        set: { lastSeenAt: new Date() },
      });

    await ingestCanonicalEvent({
      organisationId: source.organisationId,
      sourceType: "native",
      verificationStatus: "observed",
      event: {
        eventId: generateEventId("visit"),
        eventName: "landing_page_visit",
        campaignId: source.campaignId,
        campaignSourceId: source.id,
        occurredAt: new Date().toISOString(),
        environment: "production",
        metadata: {
          source_slug: source.sourceSlug,
          ...(source.channel ? { channel: source.channel } : {}),
          campaign: source.campaignName,
        },
      },
    });
  } catch (error) {
    // Never block the redirect because telemetry failed; log for review.
    logger.error("Failed to record tracking visit", {
      error,
      requestId: getRequestId(request.headers),
    });
  }

  return response;
}
