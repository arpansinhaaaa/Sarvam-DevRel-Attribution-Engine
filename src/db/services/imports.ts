import { and, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { auditLogs, importBatches } from "@/db/schema";
import {
  ingestCanonicalEvents,
  type BatchIngestResult,
} from "@/db/services/telemetry";
import { bumpAnalyticsVersion } from "@/lib/analytics-cache";
import {
  buildPaginationMeta,
  parsePagination,
  type PaginatedResult,
} from "@/lib/pagination";
import type { CanonicalEventInput } from "@/lib/telemetry";

export type ImportBatchRow = {
  id: string;
  importType: string;
  filename: string;
  status: string;
  importedCount: number;
  rejectedCount: number;
  createdAt: Date;
};

export async function listImportBatches(
  organisationId: string,
): Promise<ImportBatchRow[]> {
  const db = getDb();
  return db
    .select({
      id: importBatches.id,
      importType: importBatches.importType,
      filename: importBatches.filename,
      status: importBatches.status,
      importedCount: importBatches.importedCount,
      rejectedCount: importBatches.rejectedCount,
      createdAt: importBatches.createdAt,
    })
    .from(importBatches)
    .where(eq(importBatches.organisationId, organisationId))
    .orderBy(desc(importBatches.createdAt))
    .limit(50);
}

export async function listImportBatchesPage(input: {
  organisationId: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<ImportBatchRow>> {
  const db = getDb();
  const { page, pageSize, offset } = parsePagination({
    page: input.page,
    pageSize: input.pageSize,
  });
  const where = eq(importBatches.organisationId, input.organisationId);
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: importBatches.id,
        importType: importBatches.importType,
        filename: importBatches.filename,
        status: importBatches.status,
        importedCount: importBatches.importedCount,
        rejectedCount: importBatches.rejectedCount,
        createdAt: importBatches.createdAt,
      })
      .from(importBatches)
      .where(where)
      .orderBy(desc(importBatches.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ total: count() }).from(importBatches).where(where),
  ]);
  const total = Number(totalRows[0]?.total ?? 0);
  return { rows, ...buildPaginationMeta({ total, page, pageSize }) };
}

export type ImportResult = BatchIngestResult & {
  batchId: string;
  status: "completed" | "failed";
};

export async function importCanonicalEvents(input: {
  organisationId: string;
  actorUserId: string;
  filename: string;
  events: CanonicalEventInput[];
  rowErrors?: Array<{ rowNumber: number; message: string }>;
}): Promise<ImportResult> {
  const db = getDb();
  const [batch] = await db
    .insert(importBatches)
    .values({
      organisationId: input.organisationId,
      importType: "canonical_events",
      filename: input.filename,
      status: "processing",
      createdByUserId: input.actorUserId,
    })
    .returning({ id: importBatches.id });

  let result: BatchIngestResult;
  try {
    result = await ingestCanonicalEvents({
      organisationId: input.organisationId,
      sourceType: "import",
      verificationStatus: "imported",
      events: input.events,
    });
  } catch (error) {
    await db
      .update(importBatches)
      .set({ status: "failed" })
      .where(eq(importBatches.id, batch.id));
    throw error;
  }

  const rowErrors = input.rowErrors ?? [];
  const rejectedCount = result.rejected.length + rowErrors.length;
  const status: "completed" | "failed" =
    result.accepted > 0 || rejectedCount === 0 ? "completed" : "failed";

  await db.transaction(async (tx) => {
    await tx
      .update(importBatches)
      .set({
        status,
        importedCount: result.accepted,
        rejectedCount,
      })
      .where(eq(importBatches.id, batch.id));
    await tx.insert(auditLogs).values({
      organisationId: input.organisationId,
      actorUserId: input.actorUserId,
      action: "import.completed",
      resourceType: "import_batch",
      resourceId: batch.id,
      metadata: {
        filename: input.filename,
        accepted: result.accepted,
        duplicates: result.duplicates,
        rowErrors: rowErrors.slice(0, 100),
        rejected: result.rejected.slice(0, 100),
      },
    });
  });

  await bumpAnalyticsVersion(input.organisationId);
  return { batchId: batch.id, status, ...result };
}

export type ImportBatchDetail = ImportBatchRow & {
  rejected: Array<{ eventId: string; reason: string }>;
  rowErrors: Array<{ rowNumber: number; message: string }>;
};

export async function getImportBatchDetail(input: {
  organisationId: string;
  batchId: string;
}): Promise<ImportBatchDetail | null> {
  const db = getDb();
  const [batch] = await db
    .select({
      id: importBatches.id,
      importType: importBatches.importType,
      filename: importBatches.filename,
      status: importBatches.status,
      importedCount: importBatches.importedCount,
      rejectedCount: importBatches.rejectedCount,
      createdAt: importBatches.createdAt,
    })
    .from(importBatches)
    .where(
      and(
        eq(importBatches.id, input.batchId),
        eq(importBatches.organisationId, input.organisationId),
      ),
    )
    .limit(1);
  if (!batch) return null;
  const [log] = await db
    .select({ metadata: auditLogs.metadata })
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.organisationId, input.organisationId),
        eq(auditLogs.resourceType, "import_batch"),
        eq(auditLogs.resourceId, input.batchId),
        eq(auditLogs.action, "import.completed"),
      ),
    )
    .orderBy(desc(auditLogs.createdAt))
    .limit(1);
  const rawRejected = log?.metadata?.rejected;
  const rejected = Array.isArray(rawRejected)
    ? rawRejected.filter(
        (item): item is { eventId: string; reason: string } =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as { eventId?: unknown }).eventId === "string" &&
          typeof (item as { reason?: unknown }).reason === "string",
      )
    : [];
  const rawRowErrors = log?.metadata?.rowErrors;
  const rowErrors = Array.isArray(rawRowErrors)
    ? rawRowErrors.filter(
        (item): item is { rowNumber: number; message: string } =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as { rowNumber?: unknown }).rowNumber === "number" &&
          typeof (item as { message?: unknown }).message === "string",
      )
    : [];
  return { ...batch, rejected, rowErrors };
}
