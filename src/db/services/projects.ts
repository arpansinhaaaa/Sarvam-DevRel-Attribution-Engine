import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  auditLogs,
  campaigns,
  canonicalEvents,
  events,
  githubRepositories,
  participants,
  projectReviews,
  projectSubmissions,
  users,
} from "@/db/schema";
import {
  ingestCanonicalEventInTransaction,
  TelemetryValidationError,
} from "@/db/services/telemetry";
import { bumpAnalyticsVersion } from "@/lib/analytics-cache";
import {
  buildPaginationMeta,
  parsePagination,
  type PaginatedResult,
} from "@/lib/pagination";
import {
  hasProjectEvidence,
  projectStatusForDecision,
  type ProjectReviewDecision,
  type ProjectSubmissionStatus,
} from "@/lib/projects";

export class ProjectNotFoundError extends Error {}
export class ProjectValidationError extends Error {}

export type ProjectSubmissionListRow = {
  id: string;
  participantId: string;
  participantName: string | null;
  campaignId: string | null;
  campaignName: string | null;
  eventId: string | null;
  eventName: string | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  description: string | null;
  status: ProjectSubmissionStatus;
  submittedAt: Date;
  latestReviewDecision: string | null;
  latestReviewReason: string | null;
};

export type ProjectReviewRow = {
  id: string;
  decision: string;
  reason: string | null;
  reviewerUserId: string | null;
  reviewerName: string | null;
  createdAt: Date;
};

export type ProjectSubmissionDetail = ProjectSubmissionListRow & {
  reviews: ProjectReviewRow[];
};

/**
 * Records a developer project submission and emits a native observed
 * `project_submitted` canonical event. A submission is never counted as a
 * verified project until a human reviewer approves it.
 */
export async function submitProject(input: {
  organisationId: string;
  actorUserId: string;
  participantId: string;
  campaignId?: string | null;
  eventId?: string | null;
  repositoryUrl?: string | null;
  demoUrl?: string | null;
  description?: string | null;
}): Promise<{ id: string }> {
  const db = getDb();
  const repositoryUrl = input.repositoryUrl?.trim() || null;
  const demoUrl = input.demoUrl?.trim() || null;
  const description = input.description?.trim() || null;
  if (!hasProjectEvidence({ repositoryUrl, demoUrl })) {
    throw new ProjectValidationError(
      "Add a repository URL or a live demo URL as evidence.",
    );
  }

  return db.transaction(async (tx) => {
    const [participant] = await tx
      .select({ id: participants.id })
      .from(participants)
      .where(
        and(
          eq(participants.id, input.participantId),
          eq(participants.organisationId, input.organisationId),
        ),
      )
      .limit(1);
    if (!participant) {
      throw new ProjectValidationError(
        "Participant not found in this organisation.",
      );
    }
    if (input.campaignId) {
      const [campaign] = await tx
        .select({ id: campaigns.id })
        .from(campaigns)
        .where(
          and(
            eq(campaigns.id, input.campaignId),
            eq(campaigns.organisationId, input.organisationId),
          ),
        )
        .limit(1);
      if (!campaign) {
        throw new ProjectValidationError(
          "Campaign not found in this organisation.",
        );
      }
    }
    if (input.eventId) {
      const [event] = await tx
        .select({ id: events.id })
        .from(events)
        .where(
          and(
            eq(events.id, input.eventId),
            eq(events.organisationId, input.organisationId),
          ),
        )
        .limit(1);
      if (!event) {
        throw new ProjectValidationError(
          "Event not found in this organisation.",
        );
      }
    }

    const [submission] = await tx
      .insert(projectSubmissions)
      .values({
        organisationId: input.organisationId,
        participantId: input.participantId,
        campaignId: input.campaignId ?? null,
        eventId: input.eventId ?? null,
        repositoryUrl,
        demoUrl,
        description,
        status: "submitted",
      })
      .returning({ id: projectSubmissions.id });

    try {
      await ingestCanonicalEventInTransaction(tx, {
        organisationId: input.organisationId,
        sourceType: "native",
        verificationStatus: "observed",
        event: {
          eventId: `project-submitted:${submission.id}`,
          eventName: "project_submitted",
          participantId: input.participantId,
          projectId: submission.id,
          campaignId: input.campaignId ?? undefined,
          eventRecordId: input.eventId ?? undefined,
          occurredAt: new Date().toISOString(),
          environment: "production",
          metadata: {
            project: submission.id,
            // Metadata values are capped at 200 characters; omit longer URLs
            // instead of failing the submission.
            ...(repositoryUrl && repositoryUrl.length <= 200
              ? { repository: repositoryUrl }
              : {}),
          },
        },
      });
    } catch (error) {
      if (error instanceof TelemetryValidationError) {
        throw new ProjectValidationError(error.message);
      }
      throw error;
    }

    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "project.submitted",
      resourceType: "project_submission",
      resourceId: submission.id,
      metadata: {
        participantId: input.participantId,
        campaignId: input.campaignId ?? null,
        eventId: input.eventId ?? null,
      },
    });

    await bumpAnalyticsVersion(input.organisationId);
    return { id: submission.id };
  });
}

/**
 * Records a human review decision and updates the submission status.
 * Approving a project emits an admin-verified `project_verified` event.
 */
export async function reviewProject(input: {
  organisationId: string;
  actorUserId: string;
  submissionId: string;
  decision: ProjectReviewDecision;
  reason?: string | null;
  prismPayload?: Record<string, unknown> | null;
}): Promise<{ id: string; status: ProjectSubmissionStatus }> {
  const db = getDb();
  const status = projectStatusForDecision(input.decision);
  const reason = input.reason?.trim() || null;

  return db.transaction(async (tx) => {
    const [submission] = await tx
      .select({
        id: projectSubmissions.id,
        participantId: projectSubmissions.participantId,
        campaignId: projectSubmissions.campaignId,
        eventId: projectSubmissions.eventId,
      })
      .from(projectSubmissions)
      .where(
        and(
          eq(projectSubmissions.id, input.submissionId),
          eq(projectSubmissions.organisationId, input.organisationId),
        ),
      )
      .limit(1);
    if (!submission) {
      throw new ProjectNotFoundError(
        "Project submission not found in this organisation.",
      );
    }

    await tx
      .update(projectSubmissions)
      .set({ status })
      .where(
        and(
          eq(projectSubmissions.id, input.submissionId),
          eq(projectSubmissions.organisationId, input.organisationId),
        ),
      );
    await tx.insert(projectReviews).values({
      organisationId: input.organisationId,
      submissionId: input.submissionId,
      reviewerUserId: input.actorUserId,
      decision: input.decision,
      reason,
      prismPayload: input.prismPayload ?? null,
    });
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "project.reviewed",
      resourceType: "project_submission",
      resourceId: input.submissionId,
      metadata: { decision: input.decision, status },
    });

    const verifiedEventId = `project-verified:${submission.id}`;
    if (status === "approved") {
      await ingestCanonicalEventInTransaction(tx, {
        organisationId: input.organisationId,
        sourceType: "admin",
        verificationStatus: "admin_verified",
        event: {
          eventId: verifiedEventId,
          eventName: "project_verified",
          participantId: submission.participantId,
          projectId: submission.id,
          campaignId: submission.campaignId ?? undefined,
          eventRecordId: submission.eventId ?? undefined,
          occurredAt: new Date().toISOString(),
          environment: "production",
          metadata: { project: submission.id },
        },
      });
    } else {
      // Re-reviewing away from approved removes the verification event so the
      // journey and evidence graph stop showing project_verified. Re-approval
      // re-ingests the same external event id.
      await tx
        .delete(canonicalEvents)
        .where(
          and(
            eq(canonicalEvents.organisationId, input.organisationId),
            eq(canonicalEvents.externalEventId, verifiedEventId),
          ),
        );
    }

    await bumpAnalyticsVersion(input.organisationId);
    return { id: submission.id, status };
  });
}

function normalizeRepositoryUrl(value: string): string {
  return value.trim().toLowerCase().replace(/\.git$/, "").replace(/\/+$/, "");
}

/**
 * True when the developer has a linked GitHub repository that matches the
 * submission's repository URL. Used as one evidence signal for review
 * assistance; it never approves a project on its own.
 */
export async function hasLinkedGithubRepository(input: {
  organisationId: string;
  participantId: string;
  repositoryUrl?: string | null;
}): Promise<boolean> {
  const target = normalizeRepositoryUrl(input.repositoryUrl ?? "");
  if (!target) return false;
  const db = getDb();
  const rows = await db
    .select({
      htmlUrl: githubRepositories.htmlUrl,
      fullName: githubRepositories.fullName,
    })
    .from(githubRepositories)
    .where(
      and(
        eq(githubRepositories.organisationId, input.organisationId),
        eq(githubRepositories.participantId, input.participantId),
      ),
    );
  return rows.some((row) => {
    const htmlUrl = normalizeRepositoryUrl(row.htmlUrl ?? "");
    if (htmlUrl && htmlUrl === target) return true;
    return target.endsWith(`/${row.fullName.toLowerCase()}`);
  });
}

export async function listProjectSubmissions(input: {
  organisationId: string;
  status?: ProjectSubmissionStatus | null;
  campaignId?: string | null;
  participantId?: string | null;
  search?: string | null;
}): Promise<ProjectSubmissionListRow[]> {
  const db = getDb();
  const search = input.search?.trim() || null;
  const rows = await db
    .select({
      id: projectSubmissions.id,
      participantId: projectSubmissions.participantId,
      participantName: participants.displayName,
      campaignId: projectSubmissions.campaignId,
      campaignName: campaigns.name,
      eventId: projectSubmissions.eventId,
      eventName: events.name,
      repositoryUrl: projectSubmissions.repositoryUrl,
      demoUrl: projectSubmissions.demoUrl,
      description: projectSubmissions.description,
      status: projectSubmissions.status,
      submittedAt: projectSubmissions.submittedAt,
    })
    .from(projectSubmissions)
    .leftJoin(
      participants,
      eq(projectSubmissions.participantId, participants.id),
    )
    .leftJoin(campaigns, eq(projectSubmissions.campaignId, campaigns.id))
    .leftJoin(events, eq(projectSubmissions.eventId, events.id))
    .where(
      and(
        eq(projectSubmissions.organisationId, input.organisationId),
        ...(input.status
          ? [eq(projectSubmissions.status, input.status)]
          : []),
        ...(input.campaignId
          ? [eq(projectSubmissions.campaignId, input.campaignId)]
          : []),
        ...(input.participantId
          ? [eq(projectSubmissions.participantId, input.participantId)]
          : []),
        ...(search
          ? [
              sql`(${participants.displayName} ilike ${`%${search}%`} or ${campaigns.name} ilike ${`%${search}%`} or ${projectSubmissions.description} ilike ${`%${search}%`})`,
            ]
          : []),
      ),
    )
    .orderBy(desc(projectSubmissions.submittedAt))
    .limit(200);

  if (rows.length === 0) return [];

  const reviewRows = await db
    .select({
      submissionId: projectReviews.submissionId,
      decision: projectReviews.decision,
      reason: projectReviews.reason,
    })
    .from(projectReviews)
    .where(
      and(
        eq(projectReviews.organisationId, input.organisationId),
        inArray(
          projectReviews.submissionId,
          rows.map((row) => row.id),
        ),
      ),
    )
    .orderBy(desc(projectReviews.createdAt));

  const latestBySubmission = new Map<
    string,
    { decision: string; reason: string | null }
  >();
  for (const review of reviewRows) {
    if (!latestBySubmission.has(review.submissionId)) {
      latestBySubmission.set(review.submissionId, {
        decision: review.decision,
        reason: review.reason,
      });
    }
  }

  return rows.map((row) => ({
    ...row,
    latestReviewDecision: latestBySubmission.get(row.id)?.decision ?? null,
    latestReviewReason: latestBySubmission.get(row.id)?.reason ?? null,
  }));
}

export async function listProjectSubmissionsPage(input: {
  organisationId: string;
  status?: ProjectSubmissionStatus | null;
  campaignId?: string | null;
  participantId?: string | null;
  search?: string | null;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<ProjectSubmissionListRow>> {
  const db = getDb();
  const { page, pageSize, offset } = parsePagination({
    page: input.page,
    pageSize: input.pageSize,
  });
  const search = input.search?.trim() || null;
  const where = and(
    eq(projectSubmissions.organisationId, input.organisationId),
    ...(input.status ? [eq(projectSubmissions.status, input.status)] : []),
    ...(input.campaignId
      ? [eq(projectSubmissions.campaignId, input.campaignId)]
      : []),
    ...(input.participantId
      ? [eq(projectSubmissions.participantId, input.participantId)]
      : []),
    ...(search
      ? [
          sql`(${participants.displayName} ilike ${`%${search}%`} or ${campaigns.name} ilike ${`%${search}%`} or ${projectSubmissions.description} ilike ${`%${search}%`})`,
        ]
      : []),
  );
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: projectSubmissions.id,
        participantId: projectSubmissions.participantId,
        participantName: participants.displayName,
        campaignId: projectSubmissions.campaignId,
        campaignName: campaigns.name,
        eventId: projectSubmissions.eventId,
        eventName: events.name,
        repositoryUrl: projectSubmissions.repositoryUrl,
        demoUrl: projectSubmissions.demoUrl,
        description: projectSubmissions.description,
        status: projectSubmissions.status,
        submittedAt: projectSubmissions.submittedAt,
      })
      .from(projectSubmissions)
      .leftJoin(
        participants,
        eq(projectSubmissions.participantId, participants.id),
      )
      .leftJoin(campaigns, eq(projectSubmissions.campaignId, campaigns.id))
      .leftJoin(events, eq(projectSubmissions.eventId, events.id))
      .where(where)
      .orderBy(desc(projectSubmissions.submittedAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ total: count() })
      .from(projectSubmissions)
      .leftJoin(
        participants,
        eq(projectSubmissions.participantId, participants.id),
      )
      .leftJoin(campaigns, eq(projectSubmissions.campaignId, campaigns.id))
      .leftJoin(events, eq(projectSubmissions.eventId, events.id))
      .where(where),
  ]);
  const total = Number(totalRows[0]?.total ?? 0);
  if (rows.length === 0) {
    return { rows: [], ...buildPaginationMeta({ total, page, pageSize }) };
  }
  const reviewRows = await db
    .select({
      submissionId: projectReviews.submissionId,
      decision: projectReviews.decision,
      reason: projectReviews.reason,
    })
    .from(projectReviews)
    .where(
      and(
        eq(projectReviews.organisationId, input.organisationId),
        inArray(
          projectReviews.submissionId,
          rows.map((row) => row.id),
        ),
      ),
    )
    .orderBy(desc(projectReviews.createdAt));
  const latestBySubmission = new Map<
    string,
    { decision: string; reason: string | null }
  >();
  for (const review of reviewRows) {
    if (!latestBySubmission.has(review.submissionId)) {
      latestBySubmission.set(review.submissionId, {
        decision: review.decision,
        reason: review.reason,
      });
    }
  }
  const rowsWithReviews = rows.map((row) => ({
    ...row,
    latestReviewDecision: latestBySubmission.get(row.id)?.decision ?? null,
    latestReviewReason: latestBySubmission.get(row.id)?.reason ?? null,
  }));
  return {
    rows: rowsWithReviews,
    ...buildPaginationMeta({ total, page, pageSize }),
  };
}

export async function countProjectSubmissionsByStatus(
  organisationId: string,
): Promise<Record<ProjectSubmissionStatus | "total", number>> {
  const db = getDb();
  const rows = await db
    .select({ status: projectSubmissions.status, total: count() })
    .from(projectSubmissions)
    .where(eq(projectSubmissions.organisationId, organisationId))
    .groupBy(projectSubmissions.status);
  const counts = {
    total: 0,
    submitted: 0,
    under_review: 0,
    approved: 0,
    changes_requested: 0,
    not_eligible: 0,
  } as Record<ProjectSubmissionStatus | "total", number>;
  for (const row of rows) {
    const value = Number(row.total);
    counts[row.status] = value;
    counts.total += value;
  }
  return counts;
}

export async function getProjectSubmission(input: {
  organisationId: string;
  submissionId: string;
}): Promise<ProjectSubmissionDetail> {
  const db = getDb();
  const [row] = await db
    .select({
      id: projectSubmissions.id,
      participantId: projectSubmissions.participantId,
      participantName: participants.displayName,
      campaignId: projectSubmissions.campaignId,
      campaignName: campaigns.name,
      eventId: projectSubmissions.eventId,
      eventName: events.name,
      repositoryUrl: projectSubmissions.repositoryUrl,
      demoUrl: projectSubmissions.demoUrl,
      description: projectSubmissions.description,
      status: projectSubmissions.status,
      submittedAt: projectSubmissions.submittedAt,
    })
    .from(projectSubmissions)
    .leftJoin(
      participants,
      eq(projectSubmissions.participantId, participants.id),
    )
    .leftJoin(campaigns, eq(projectSubmissions.campaignId, campaigns.id))
    .leftJoin(events, eq(projectSubmissions.eventId, events.id))
    .where(
      and(
        eq(projectSubmissions.id, input.submissionId),
        eq(projectSubmissions.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!row) {
    throw new ProjectNotFoundError(
      "Project submission not found in this organisation.",
    );
  }

  const reviews = await db
    .select({
      id: projectReviews.id,
      decision: projectReviews.decision,
      reason: projectReviews.reason,
      reviewerUserId: projectReviews.reviewerUserId,
      reviewerName: users.name,
      createdAt: projectReviews.createdAt,
    })
    .from(projectReviews)
    .leftJoin(users, eq(projectReviews.reviewerUserId, users.id))
    .where(
      and(
        eq(projectReviews.organisationId, input.organisationId),
        eq(projectReviews.submissionId, input.submissionId),
      ),
    )
    .orderBy(desc(projectReviews.createdAt));

  const latest = reviews[0] ?? null;
  return {
    ...row,
    latestReviewDecision: latest?.decision ?? null,
    latestReviewReason: latest?.reason ?? null,
    reviews,
  };
}
