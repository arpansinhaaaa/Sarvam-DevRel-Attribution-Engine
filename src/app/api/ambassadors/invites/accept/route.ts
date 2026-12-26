import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { acceptInvite, InviteError } from "@/db/services/ambassadors";
import { getAuth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const acceptSchema = z.object({
  token: z.string().min(20).max(128),
  consentAccepted: z.literal(true),
});

export async function POST(request: Request) {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    return NextResponse.json(
      { error: "You must be signed in to accept an invitation." },
      { status: 401 },
    );
  }

  const limit = await checkRateLimit(`invite-accept:${session.user.id}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Wait a minute and try again." },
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

  const parsed = acceptSchema.safeParse(payload);
  if (!parsed.success) {
    const consentIssue = parsed.error.issues.some(
      (issue) => issue.path[0] === "consentAccepted",
    );
    return NextResponse.json(
      {
        error: consentIssue
          ? "You must accept the privacy notice to join."
          : "A valid invitation token is required.",
      },
      { status: 400 },
    );
  }

  try {
    const result = await acceptInvite({
      token: parsed.data.token,
      userId: session.user.id,
      consentAccepted: parsed.data.consentAccepted,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof InviteError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
