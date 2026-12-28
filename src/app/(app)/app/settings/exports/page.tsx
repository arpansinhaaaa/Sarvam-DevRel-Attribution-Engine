import Link from "next/link";
import ScheduledExportsManager from "@/components/scheduled-exports-manager";
import {
  NoOrganisationState,
  PageHeader,
  SectionCard,
  buttonSecondary,
} from "@/components/ui";
import {
  EXPORT_CSV_DATASETS,
  exportCsvDatasetLabel,
} from "@/db/services/export";
import { listScheduledExports } from "@/db/services/scheduled-exports";
import { canManageScheduledExports } from "@/lib/rbac";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function ExportsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Exports" />;
  }
  if (!canManageScheduledExports(membership.role)) {
    return (
      <div className="max-w-4xl space-y-6">
        <PageHeader
          title="Exports"
          description="Download CSV datasets and schedule recurring exports."
        />
        <SectionCard title="Access denied">
          <p className="text-sm text-ink-muted">
            Only organisation owners and admins can manage exports.
          </p>
        </SectionCard>
      </div>
    );
  }

  const scheduled = await listScheduledExports(membership.organisationId);
  const datasetOptions = [
    { key: "full", label: "Full organisation export", format: "json" as const },
    ...EXPORT_CSV_DATASETS.map((dataset) => ({
      key: dataset.key,
      label: dataset.label,
      format: "csv" as const,
    })),
  ];

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Exports"
        description={`${membership.organisationName} · Download CSV datasets and schedule recurring exports by email.`}
        actions={
          <Link
            href="/app/settings"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Back to settings
          </Link>
        }
      />

      <SectionCard
        title="Download now"
        description="CSV downloads exclude encrypted email fields and integration secrets. The full JSON export is also available."
      >
        <div className="flex flex-wrap gap-2">
          {EXPORT_CSV_DATASETS.map((dataset) => (
            <a
              key={dataset.key}
              href={`/api/organisations/${membership.organisationId}/export/csv?dataset=${dataset.key}`}
              className={buttonSecondary}
            >
              {exportCsvDatasetLabel(dataset.key)} (CSV)
            </a>
          ))}
          <a
            href={`/api/organisations/${membership.organisationId}/export`}
            className={buttonSecondary}
          >
            Full organisation export (JSON)
          </a>
        </div>
      </SectionCard>

      <SectionCard
        title="Scheduled exports"
        description="Send a dataset to the configured recipients on a daily, weekly or monthly schedule. The cron job runs every day at 03:00 UTC."
      >
        <ScheduledExportsManager
          organisationId={membership.organisationId}
          initial={scheduled.map((row) => ({
            id: row.id,
            dataset: row.dataset,
            format: row.format,
            frequency: row.frequency,
            recipients: row.recipients,
            enabled: row.enabled,
            lastRunAt: row.lastRunAt ? row.lastRunAt.toISOString() : null,
            nextRunAt: row.nextRunAt.toISOString(),
            createdAt: row.createdAt.toISOString(),
          }))}
          datasetOptions={datasetOptions}
        />
      </SectionCard>
    </div>
  );
}
