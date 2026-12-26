import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createEvent,
  EventValidationError,
  listEventsPage,
} from "@/db/services/events";
import { parsePagination } from "@/lib/pagination";
import {
  canManageProgramme,
  canViewAnalytics,
} from "@/lib/rbac";
import { enforceRateLimit } from "@/lib/rate-limit-http";
import { httpUrlSchema } from "@/lib/validation";
import {
  getCurrentUser,
  getOrganisationAccess,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const eventStatusValues = [
  "draft",
  "submitted",
  "approved",
  "rejected",
  "completed",
  "cancelled",
] as const;

const listQuerySchema = z.object({
  organisationId: z.string().uuid(),
  status: z.enum(eventStatusValues).optional(),
  eventType: z.string().trim().max(50).optional(),
  stateId: z.string().uuid().optional(),
  cityId: z.string().uuid().optional(),
  collegeId: z.string().uuid().optional(),
  campaignId: z.string().uuid().optional(),
  q: z.string().trim().max(100).optional(),
});

const createEventSchema = z.object({
  organisationId: z.string().uuid(),
  name: z.string().trim().min(2).max(150),
  eventType: z.string().trim().min(1).max(50),
  description: z.string().trim().max(2000).optional(),
  objectives: z.string().trim().max(2000).optional(),
  campaignId: z.string().uuid().optional(),
  cohortId: z.string().uuid().optional(),
  stateId: z.string().uuid().optional(),
  cityId: z.string().uuid().optional(),
  collegeId: z.string().uuid().optional(),
  venue: z.string().trim().max(200).optional(),
  format: z.enum(["online", "offline", "hybrid"]),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  registrationUrl: httpUrlSchema.optional(),
  capacity: z.number().int().min(0).max(100000).optional(),
  primaryAmbassadorId: z.string().uuid().optional(),
  coOrganiserAmbassadorIds: z.array(z.string().uuid()).max(10).optional(),
  asDraft: z.boolean().optional(),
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
    eventType: url.searchParams.get("eventType") ?? undefined,
    stateId: url.searchParams.get("stateId") ?? undefined,
    cityId: url.searchParams.get("cityId") ?? undefined,
    collegeId: url.searchParams.get("collegeId") ?? undefined,
    campaignId: url.searchParams.get("campaignId") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid filters." }, { status: 400 });
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }
  if (access.role !== "ambassador" && !canViewAnalytics(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot view events." },
      { status: 403 },
    );
  }

  const { page, pageSize } = parsePagination({
    page: url.searchParams.get("page"),
    pageSize: url.searchParams.get("pageSize"),
  });
  const result = await listEventsPage({
    organisationId: parsed.data.organisationId,
    status: parsed.data.status ?? null,
    eventType: parsed.data.eventType ?? null,
    stateId: parsed.data.stateId ?? null,
    cityId: parsed.data.cityId ?? null,
    collegeId: parsed.data.collegeId ?? null,
    campaignId: parsed.data.campaignId ?? null,
    search: parsed.data.q ?? null,
    ambassadorId: access.ambassadorId,
    page,
    pageSize,
  });

  return NextResponse.json({
    events: result.rows,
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
    `event-create:${user.id}`,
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

  const parsed = createEventSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid event details." },
      { status: 400 },
    );
  }

  const access = await getOrganisationAccess(
    user.id,
    parsed.data.organisationId,
  );
  if (!access) {
    return NextResponse.json(
      { error: "You do not have access to this organisation." },
      { status: 403 },
    );
  }

  const isAmbassador = access.role === "ambassador";
  if (!isAmbassador && !canManageProgramme(access.role)) {
    return NextResponse.json(
      { error: "Your role cannot create events." },
      { status: 403 },
    );
  }

  try {
    const result = await createEvent({
      organisationId: parsed.data.organisationId,
      createdByUserId: user.id,
      createdByRole: access.role,
      primaryAmbassadorId: isAmbassador
        ? access.ambassadorId
        : (parsed.data.primaryAmbassadorId ?? null),
      coOrganiserAmbassadorIds: parsed.data.coOrganiserAmbassadorIds,
      name: parsed.data.name,
      eventType: parsed.data.eventType,
      description: parsed.data.description ?? null,
      objectives: parsed.data.objectives ?? null,
      campaignId: parsed.data.campaignId ?? null,
      cohortId: parsed.data.cohortId ?? null,
      stateId: parsed.data.stateId ?? null,
      cityId: parsed.data.cityId ?? null,
      collegeId: parsed.data.collegeId ?? null,
      venue: parsed.data.venue ?? null,
      format: parsed.data.format,
      startsAt: parsed.data.startsAt
        ? new Date(parsed.data.startsAt)
        : null,
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
      registrationUrl: parsed.data.registrationUrl ?? null,
      capacity: parsed.data.capacity ?? null,
      asDraft: parsed.data.asDraft,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof EventValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
