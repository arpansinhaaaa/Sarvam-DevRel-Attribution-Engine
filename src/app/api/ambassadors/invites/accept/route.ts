import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { acceptInvite, InviteError } from "@/db/services/ambassadors";
import { getAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

const acceptSchema = z.object({
  token: z.string().min(20).max(128),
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
    return NextResponse.json(
      { error: "A valid invitation token is required." },
      { status: 400 },
    );
  }

  try {
    const result = await acceptInvite({
      token: parsed.data.token,
      userId: session.user.id,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof InviteError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
