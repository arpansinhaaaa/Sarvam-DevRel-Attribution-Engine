import { NextResponse } from "next/server";
import { z } from "zod";
import {
  EvidenceGraphNotFoundError,
  getEvidenceGraph,
} from "@/db/services/evidence-graph";
import { canViewAnalytics } from "@/lib/rbac";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const querySchema = z
  .object({
    organisationId: z.string().uuid(),
    participantId: z.string().uuid().optional(),
    campaignId: z.string().uuid().optional(),
  })
  .refine(
    (value) =>
      Boolean(value.participantId) !== Boolean(value.campaignId),
    { message: "Provide exactly one of participantId or campaignId." },
  );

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
    participantId: url.searchParams.get("participantId") ?? undefined,
    campaignId: url.searchParams.get("campaignId") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose a valid organisation and one developer or campaign." },
      { status: 400 },
    );
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  try {
    const graph = await getEvidenceGraph({
      organisationId: parsed.data.organisationId,
      participantId: parsed.data.participantId ?? null,
      campaignId: parsed.data.campaignId ?? null,
    });
    return NextResponse.json({ graph });
  } catch (error) {
    if (error instanceof EvidenceGraphNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
