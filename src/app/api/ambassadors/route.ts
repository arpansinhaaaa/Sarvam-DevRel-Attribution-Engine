import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { listAmbassadorsPage } from "@/db/services/ambassadors";
import { getAuth } from "@/lib/auth";
import { parsePagination } from "@/lib/pagination";
import { canViewAnalytics } from "@/lib/rbac";
import type { OrganisationRole } from "@/lib/rbac";
import { requireOrganisationRole } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const directoryQuerySchema = z.object({
  organisationId: z.string().uuid(),
  q: z.string().trim().max(100).optional(),
  status: z
    .enum(["pending", "active", "inactive", "suspended", "archived"])
    .optional(),
});

export async function GET(request: Request) {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }

  const url = new URL(request.url);
  const parsed = directoryQuerySchema.safeParse({
    organisationId: url.searchParams.get("organisationId") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid filters." }, { status: 400 });
  }

  let role: OrganisationRole | undefined;
  try {
    role = await requireOrganisationRole(
      session.user.id,
      parsed.data.organisationId,
    );
  } catch {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }
  if (!role || !canViewAnalytics(role)) {
    return NextResponse.json(
      { error: "Your role cannot view the ambassador directory." },
      { status: 403 },
    );
  }

  const { page, pageSize } = parsePagination({
    page: url.searchParams.get("page"),
    pageSize: url.searchParams.get("pageSize"),
  });
  const result = await listAmbassadorsPage({
    organisationId: parsed.data.organisationId,
    search: parsed.data.q ?? null,
    status: parsed.data.status ?? null,
    page,
    pageSize,
  });

  return NextResponse.json({
    ambassadors: result.rows,
    pagination: {
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    },
  });
}
