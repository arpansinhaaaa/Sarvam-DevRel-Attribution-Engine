import Link from "next/link";
import CreateCampaignForm from "@/components/create-campaign-form";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { listCampaigns } from "@/db/services/campaigns";
import { listActivationDefinitions } from "@/db/services/activation";
import {
  CAMPAIGN_STATUSES,
  CAMPAIGN_TYPES,
  campaignTypeLabel,
} from "@/lib/campaigns";
import { formatDate } from "@/lib/format";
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

  const [rows, activationDefinitions] = await Promise.all([
    listCampaigns({
      organisationId: membership.organisationId,
      status,
      campaignType,
      search: q || null,
    }),
    listActivationDefinitions(membership.organisationId),
  ]);

  const totals = rows.reduce(
    (acc, row) => ({
      registrations: acc.registrations + row.registrations,
      attendance: acc.attendance + row.attendance,
      verifiedActivations: acc.verifiedActivations + row.verifiedApiActivations,
      verifiedProjects: acc.verifiedProjects + row.verifiedProjects,
    }),
    { registrations: 0, attendance: 0, verifiedActivations: 0, verifiedProjects: 0 },
  );
  const activeCount = rows.filter((row) => row.status === "active").length;
  const canManage = canManageProgramme(membership.role);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Campaigns"
        description={`${membership.organisationName}. Campaigns connect tracked sources to registrations, attendance and verified developer outcomes.`}
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Campaigns" value={rows.length} />
        <StatCard label="Active" value={activeCount} />
        <StatCard label="Registrations" value={totals.registrations} />
        <StatCard
          label="Verified API activations"
          value={totals.verifiedActivations}
          hint="Verified integration events only"
        />
        <StatCard label="Verified projects" value={totals.verifiedProjects} />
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
        <p className="text-sm text-neutral-600">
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
              className="block text-xs font-medium text-neutral-700"
            >
              Search
            </label>
            <input
              id="campaign-search"
              name="q"
              type="text"
              maxLength={100}
              defaultValue={q}
              className="mt-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
            />
          </div>
          <div>
            <label
              htmlFor="campaign-status-filter"
              className="block text-xs font-medium text-neutral-700"
            >
              Status
            </label>
            <select
              id="campaign-status-filter"
              name="status"
              defaultValue={status ?? ""}
              className="mt-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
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
              className="block text-xs font-medium text-neutral-700"
            >
              Type
            </label>
            <select
              id="campaign-type-filter"
              name="campaignType"
              defaultValue={campaignType ?? ""}
              className="mt-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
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
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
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
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Campaign</th>
                  <th className="py-2 pr-4 font-medium">Type</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Dates</th>
                  <th className="py-2 pr-4 text-right font-medium">Sources</th>
                  <th className="py-2 pr-4 text-right font-medium">Regs</th>
                  <th className="py-2 pr-4 text-right font-medium">Attended</th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Verified activations
                  </th>
                  <th className="py-2 text-right font-medium">
                    Verified projects
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-neutral-100 align-top"
                  >
                    <td className="py-3 pr-4 font-medium text-neutral-900">
                      <Link
                        href={`/app/campaigns/${row.id}`}
                        className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                      >
                        {row.name}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 text-neutral-600">
                      {campaignTypeLabel(row.campaignType)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="py-3 pr-4 text-neutral-600">
                      {formatDate(row.startsAt)} – {formatDate(row.endsAt)}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.sources}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.registrations}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.attendance}
                    </td>
                    <td className="py-3 pr-4 text-right tabular-nums text-neutral-700">
                      {row.verifiedApiActivations}
                    </td>
                    <td className="py-3 text-right tabular-nums text-neutral-700">
                      {row.verifiedProjects}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
