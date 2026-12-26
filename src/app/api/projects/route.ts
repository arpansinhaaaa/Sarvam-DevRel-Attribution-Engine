import { NextResponse } from "next/server";
import { z } from "zod";
import {
  listProjectSubmissionsPage,
  ProjectValidationError,
  submitProject,
} from "@/db/services/projects";
import { TelemetryValidationError } from "@/db/services/telemetry";
import { parsePagination } from "@/lib/pagination";
import { PROJECT_SUBMISSION_STATUSES } from "@/lib/projects";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { canManageProgramme, canViewAnalytics } from "@/lib/rbac";
import { httpUrlSchema } from "@/lib/validation";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
  organisationId: z.string().uuid(),
  status: z.enum(PROJECT_SUBMISSION_STATUSES).optional(),
  campaignId: z.string().uuid().optional(),
  participantId: z.string().uuid().optional(),
  q: z.string().trim().max(100).optional(),
});

const submitProjectSchema = z.object({
  organisationId: z.string().uuid(),
  participantId: z.string().uuid(),
  campaignId: z.string().uuid().optional(),
  eventId: z.string().uuid().optional(),
  repositoryUrl: httpUrlSchema.optional(),
  demoUrl: httpUrlSchema.optional(),
  description: z.string().trim().max(2000).optional(),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const url = new URL(request.url);
  const parsed = listQuerySchema.safeParse({
    organisationId: url.searchParams.get("organisationId") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    campaignId: url.searchParams.get("campaignId") ?? undefined,
    participantId: url.searchParams.get("participantId") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid filters." }, { status: 400 });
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
  const { page, pageSize } = parsePagination({
    page: url.searchParams.get("page"),
    pageSize: url.searchParams.get("pageSize"),
  });
  const result = await listProjectSubmissionsPage({
    organisationId: parsed.data.organisationId,
    status: parsed.data.status ?? null,
    campaignId: parsed.data.campaignId ?? null,
    participantId: parsed.data.participantId ?? null,
    search: parsed.data.q ?? null,
    page,
    pageSize,
  });
  return NextResponse.json({
    submissions: result.rows,
    pagination: {
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    },
  });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You must be signed in." },
      { status: 401 },
    );
  }
  const limited = await enforceRateLimit(
    `project-submit:${user.id}`,
    60,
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
  const parsed = submitProjectSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid project submission details." },
      { status: 400 },
    );
  }
  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access || access.role === "ambassador" || !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot submit projects." },
      { status: 403 },
    );
  }
  try {
    const result = await submitProject({
      organisationId: parsed.data.organisationId,
      actorUserId: user.id,
      participantId: parsed.data.participantId,
      campaignId: parsed.data.campaignId ?? null,
      eventId: parsed.data.eventId ?? null,
      repositoryUrl: parsed.data.repositoryUrl ?? null,
      demoUrl: parsed.data.demoUrl ?? null,
      description: parsed.data.description ?? null,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (
      error instanceof ProjectValidationError ||
      error instanceof TelemetryValidationError
    ) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
