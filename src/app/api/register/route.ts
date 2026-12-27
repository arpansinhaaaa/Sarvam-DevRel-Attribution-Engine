import { NextResponse } from "next/server";
import { z } from "zod";
import {
  PublicRegistrationError,
  registerDeveloper,
} from "@/db/services/public-registration";
import { captureException } from "@/lib/error-tracking";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";
import { getRequestId } from "@/lib/request-id";

export const dynamic = "force-dynamic";

const VISITOR_COOKIE = "devrel_vid";

const bodySchema = z.object({
  campaignId: z.string().uuid(),
  sourceSlug: z.string().trim().min(1).max(120),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(200),
  consentAccepted: z.literal(true),
  referralCode: z.string().trim().max(120).optional().or(z.literal("")),
});

/** Public developer registration from a campaign tracking link. */
export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  const limit = await checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          "Too many registration attempts. Wait a minute and try again.",
      },
      { status: 429 },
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
    const consentIssue = parsed.error.issues.some(
      (issue) => issue.path[0] === "consentAccepted",
    );
    return NextResponse.json(
      {
        error: consentIssue
          ? "Please accept the privacy notice to register."
          : "Check your name, email and registration link.",
      },
      { status: 400 },
    );
  }

  const cookieHeader = request.headers.get("cookie") ?? "";
  const match = cookieHeader.match(
    new RegExp(`(?:^|; )${VISITOR_COOKIE}=([^;]+)`),
  );
  let visitorAnonymousId: string | null = null;
  if (match) {
    try {
      visitorAnonymousId = decodeURIComponent(match[1]);
    } catch {
      visitorAnonymousId = null;
    }
  }

  try {
    const result = await registerDeveloper({
      ...parsed.data,
      referralCode: parsed.data.referralCode || null,
      visitorAnonymousId,
    });
    return NextResponse.json(
      { ok: true, created: result.created },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof PublicRegistrationError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    captureException(error, {
      route: "POST /api/register",
      requestId: getRequestId(request.headers),
    });
    return NextResponse.json(
      { error: "Could not complete registration right now." },
      { status: 500 },
    );
  }
}
