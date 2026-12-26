import { NextResponse } from "next/server";
import { TeamError } from "@/db/services/team";
import { captureException } from "@/lib/error-tracking";

/** Maps a team service error to a consistent HTTP response. */
export function teamErrorResponse(
  error: unknown,
  route: string,
  requestId?: string,
): NextResponse {
  if (error instanceof TeamError) {
    const status =
      error.code === "not_found"
        ? 404
        : error.code === "conflict"
          ? 409
          : error.code === "forbidden"
            ? 403
            : 400;
    return NextResponse.json({ error: error.message }, { status });
  }
  captureException(error, { route, requestId });
  return NextResponse.json(
    { error: "Something went wrong. Try again." },
    { status: 500 },
  );
}
