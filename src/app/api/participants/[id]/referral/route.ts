import { NextResponse } from "next/server";
import { z } from "zod";
import { ReferralError, declareReferral } from "@/db/services/referrals";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageProgramme } from "@/lib/rbac";
import { getCurrentUser, getOrganisationAccess } from "@/lib/server/session";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

const referralSchema = z
  .object({
    organisationId: z.string().uuid(),
    referrerAmbassadorId: z.string().uuid().optional(),
    referrerParticipantId: z.string().uuid().optional(),
  })
  .refine(
    (value) => Boolean(value.referrerAmbassadorId || value.referrerParticipantId),
    { message: "Choose an ambassador or developer as the referrer." },
  );

/** Records a referral declared by a programme team member. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json(
      { error: "Invalid participant id." },
      { status: 400 },
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `referral-declare:${user.id}`,
    30,
    60_000,
    "Too many requests. Try again shortly.",
  );
  if (limited) return limited;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }
  const parsed = referralSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose an ambassador or developer as the referrer." },
      { status: 400 },
    );
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot declare referrals." },
      { status: 403 },
    );
  }

  try {
    const result = await declareReferral({
      organisationId: parsed.data.organisationId,
      referredParticipantId: id,
      referrerAmbassadorId: parsed.data.referrerAmbassadorId ?? null,
      referrerParticipantId: parsed.data.referrerParticipantId ?? null,
      actorUserId: user.id,
    });
    return NextResponse.json(result, { status: result.created ? 201 : 200 });
  } catch (error) {
    if (error instanceof ReferralError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }
    throw error;
  }
}
