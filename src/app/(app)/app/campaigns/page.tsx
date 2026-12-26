import Link from "next/link";
import CreateCampaignForm from "@/components/create-campaign-form";
import Pagination from "@/components/pagination";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import {
  getCampaignSummary,
  listCampaignsPage,
} from "@/db/services/campaigns";
import { listActivationDefinitions } from "@/db/services/activation";
import {
  CAMPAIGN_STATUSES,
  CAMPAIGN_TYPES,
  campaignTypeLabel,
} from "@/lib/campaigns";
import { formatDate } from "@/lib/format";
import { buildPageHref, parsePagination } from "@/lib/pagination";
import { canManageProgramme } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function CampaignsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    campaignType?: string;
    q?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Campaigns" />
    );
  }

  const params = await searchParams;
  const status =
    CAMPAIGN_STATUSES.find((value) => value === params.status) ?? null;
  const campaignType =
    typeof params.campaignType === "string" && params.campaignType.length > 0
      ? params.campaignType
      : null;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";

  const { page, pageSize } = parsePagination({
    page: params.page,
    pageSize: params.pageSize,
  });
  const [result, summary, activationDefinitions] = await Promise.all([
    listCampaignsPage({
      organisationId: membership.organisationId,
      status,
      campaignType,
      search: q || null,
      page,
      pageSize,
    }),
    getCampaignSummary(membership.organisationId),
    listActivationDefinitions(membership.organisationId),
  ]);
  const rows = result.rows;
  const canManage = canManageProgramme(membership.role);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Campaigns"
        description={`${membership.organisationName}. Campaigns connect tracked sources to registrations, attendance and verified developer outcomes.`}
        actions={
          <Link
            href="/app/campaigns/quality"
            className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand"
          >
            Campaign Quality Lab
          </Link>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Campaigns" value={summary.total} />
        <StatCard label="Active" value={summary.active} />
        <StatCard label="Registrations" value={summary.registrations} />
        <StatCard
          label="Verified API activations"
          value={summary.verifiedActivations}
          hint="Verified integration events only"
        />
        <StatCard label="Verified projects" value={summary.verifiedProjects} />
      </section>

      {canManage ? (
        <CreateCampaignForm
          organisationId={membership.organisationId}
          activationDefinitions={activationDefinitions.map((definition) => ({
            id: definition.id,
            name: definition.name,
          }))}
        />
      ) : (
        <p className="text-sm text-muted">
          Your role can view campaigns but cannot create or edit them.
        </p>
      )}

      <SectionCard
        title="Campaign directory"
        description="A click or registration is never counted as API adoption. Verified activations come only from verified integrations."
      >
        <form
          action="/app/campaigns"
          method="get"
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label
              htmlFor="campaign-search"
              className="block text-xs font-medium text-ink"
            >
              Search
            </label>
            <input
              id="campaign-search"
              name="q"
              type="text"
              maxLength={100}
              defaultValue={q}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            />
          </div>
          <div>
            <label
              htmlFor="campaign-status-filter"
              className="block text-xs font-medium text-ink"
            >
              Status
            </label>
            <select
              id="campaign-status-filter"
              name="status"
              defaultValue={status ?? ""}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              <option value="">All</option>
              {CAMPAIGN_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="campaign-type-filter"
              className="block text-xs font-medium text-ink"
            >
              Type
            </label>
            <select
              id="campaign-type-filter"
              name="campaignType"
              defaultValue={campaignType ?? ""}
              className="mt-1 rounded-lg border border-border-strong px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
            >
              <option value="">All</option>
              {CAMPAIGN_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand"
          >
            Apply filters
          </button>
        </form>

        {rows.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title="No campaigns yet"
              description="Create a campaign above, then add tracked sources to generate links and QR codes."
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Campaign</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Type</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Dates</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Sources</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Regs</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Attended</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Verified activations
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Verified projects
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-line align-top"
                  >
                    <td className="py-3 pr-4 font-medium text-ink">
                      <Link
                        href={`/app/campaigns/${row.id}`}
                        className="underline decoration-line underline-offset-2 hover:decoration-ink"
                      >
                        {row.name}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-muted">
                      {campaignTypeLabel(row.campaignType)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="py-3 pr-4 text-muted">
                      {formatDate(row.startsAt)} – {formatDate(row.endsAt)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.sources}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.registrations}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.attendance}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-ink">
                      {row.verifiedApiActivations}
                    </td>
                    <td className="py-3 text-right tabular-nums text-ink">
                      {row.verifiedProjects}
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
              basePath: "/app/campaigns",
              query: { status, campaignType, q },
              page: targetPage,
              pageSize,
            })
          }
        />
      </SectionCard>
    </div>
  );
}
