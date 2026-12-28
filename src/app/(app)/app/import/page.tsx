import Link from "next/link";
import CsvImportPanel from "@/components/csv-import-panel";
import Pagination from "@/components/pagination";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatusBadge,
  buttonSecondary,
} from "@/components/ui";
import {
  getImportBatchDetail,
  listImportBatchesPage,
} from "@/db/services/imports";
import { formatDateTime } from "@/lib/format";
import { buildPageHref, parsePagination } from "@/lib/pagination";
import { canManageIntegrations } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; pageSize?: string }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="CSV import" />;
  }
  const params = await searchParams;
  const { page, pageSize } = parsePagination({
    page: params.page,
    pageSize: params.pageSize,
  });
  const canManage = canManageIntegrations(membership.role);
  const result = await listImportBatchesPage({
    organisationId: membership.organisationId,
    page,
    pageSize,
  });
  const batches = result.rows;
  const batchesWithErrors = await Promise.all(
    batches.map(async (batch) => {
      if (batch.rejectedCount === 0) {
        return { ...batch, rejected: [], rowErrors: [] };
      }
      const detail = await getImportBatchDetail({
        organisationId: membership.organisationId,
        batchId: batch.id,
      });
      return {
        ...batch,
        rejected: detail?.rejected ?? [],
        rowErrors: detail?.rowErrors ?? [],
      };
    }),
  );

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="CSV import"
        description="Upload historical events from a spreadsheet. Imported events keep imported provenance and never count as verified integration events."
        actions={
          <Link href="/app/integrations" className={buttonSecondary}>
            Back to integrations
          </Link>
        }
      />

      <CsvImportPanel
        organisationId={membership.organisationId}
        canManage={canManage}
      />

      <SectionCard
        title="Import history"
        description="Every import batch keeps its filename, status, imported count and rejected count."
      >
        {batchesWithErrors.length === 0 ? (
          <EmptyState
            title="No imports yet"
            description="Upload a CSV file above to import historical events."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Import history</caption>
              <thead>
                <tr className="border-y border-line bg-page text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">File</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Imported</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Rejected</th>
                  <th scope="col" className="px-4 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {batchesWithErrors.map((batch) => (
                  <tr key={batch.id} className="align-top hover:bg-page">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{batch.filename}</p>
                      {batch.rejected.length > 0 ||
                      batch.rowErrors.length > 0 ? (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-xs font-semibold text-error">
                            View errors
                          </summary>
                          <ul className="mt-2 space-y-1 text-xs text-ink-muted">
                            {batch.rowErrors.map((item) => (
                              <li
                                key={`row-${item.rowNumber}-${item.message}`}
                              >
                                Row {item.rowNumber}: {item.message}
                              </li>
                            ))}
                            {batch.rejected.map((item) => (
                              <li key={`event-${item.eventId}-${item.reason}`}>
                                {item.eventId}: {item.reason}
                              </li>
                            ))}
                          </ul>
                        </details>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={batch.status} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink">
                      {batch.importedCount}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-ink">
                      {batch.rejectedCount}
                    </td>
                    <td className="px-4 py-3 text-ink-muted">
                      {formatDateTime(batch.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          total={result.total}
          buildHref={(targetPage) =>
            buildPageHref({
              basePath: "/app/import",
              page: targetPage,
              pageSize,
            })
          }
        />
      </SectionCard>
    </div>
  );
}
