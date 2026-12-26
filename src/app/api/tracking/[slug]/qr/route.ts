import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { getCampaignSourceBySlug } from "@/db/services/campaigns";
import { buildTrackingUrl } from "@/lib/campaigns";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** PNG QR code for a campaign source tracking link. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const ip = clientIpFromHeaders(request.headers);
  const limit = await checkRateLimit(`qr:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many QR code requests. Try again shortly." },
      { status: 429 },
    );
  }
  const source = await getCampaignSourceBySlug(slug);
  if (!source) {
    return NextResponse.json(
      { error: "Tracking link not found." },
      { status: 404 },
    );
  }
  const url = buildTrackingUrl(getServerEnv().APP_URL, source.sourceSlug);
  const buffer = await QRCode.toBuffer(url, {
    type: "png",
    width: 320,
    margin: 1,
  });
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
