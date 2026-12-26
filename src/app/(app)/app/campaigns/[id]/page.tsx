import Link from "next/link";
import { notFound } from "next/navigation";
import AddCampaignSourceForm from "@/components/add-campaign-source-form";
import AttributionPanel from "@/components/attribution-panel";
import CampaignEditForm from "@/components/campaign-edit-form";
import CopyButton from "@/components/copy-button";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import {
  CampaignNotFoundError,
  getCampaignDetail,
} from "@/db/services/campaigns";
import { listActivationDefinitions } from "@/db/services/activation";
import {
  buildTrackingUrl,
  campaignTypeLabel,
} from "@/lib/campaigns";
import { getServerEnv } from "@/lib/env";
import { formatDateTime, formatPercent } from "@/lib/format";
import { canManageProgramme } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Campaign" />
    );
  }

  let campaign;
  try {
    campaign = await getCampaignDetail({
      organisationId: membership.organisationId,
      campaignId: id,
    });
  } catch (error) {
    if (error instanceof CampaignNotFoundError) {
      notFound();
    }
    throw error;
  }

  const appUrl = getServerEnv().APP_URL;
  const canManage = canManageProgramme(membership.role);
  const activationDefinitions = await listActivationDefinitions(
    membership.organisationId,
  );

  return (
    <div className="max-w-6xl space-y-8">
      <div>
        <Link
          href="/app/campaigns"
          className="text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900"
        >
          Back to campaigns
        </Link>
      </div>

      <PageHeader
        title={campaign.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{campaignTypeLabel(campaign.campaignType)}</span>
            <span>·</span>
            <StatusBadge status={campaign.status} />
          </span>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Tracked visits" value={campaign.counts.visits} />
        <StatCard
          label="Registrations"
          value={campaign.counts.registrations}
          hint={`${campaign.counts.uniqueRegistrations} unique`}
        />
        <StatCard
          label="Attendance"
          value={campaign.counts.attendance}
          hint={`${formatPercent(campaign.counts.attendanceConversion)} of unique registrations`}
        />
        <StatCard
          label="Verified API activations"
          value={campaign.counts.verifiedApiActivations}
          hint="Verified integration events only"
        />
        <StatCard
          label="Projects"
          value={`${campaign.counts.verifiedProjects} / ${campaign.counts.projectSubmissions}`}
          hint="Verified / submitted"
        />
      </section>

      <SectionCard title="Campaign overview">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Starts
            </dt>
            <dd className="mt-1 text-neutral-900">
              {formatDateTime(campaign.startsAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Ends
            </dt>
            <dd className="mt-1 text-neutral-900">
              {formatDateTime(campaign.endsAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Target geography
            </dt>
            <dd className="mt-1 text-neutral-900">
              {campaign.targetGeography ?? "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Conversion window
            </dt>
            <dd className="mt-1 text-neutral-900">
              {campaign.conversionWindowDays} days
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Budget
            </dt>
            <dd className="mt-1 text-neutral-900">
              {campaign.budgetAmount
                ? `${campaign.budgetCurrency} ${campaign.budgetAmount}`
                : "Not supplied"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Activation definition
            </dt>
            <dd className="mt-1 text-neutral-900">
              {campaign.activationDefinitionName ?? "Not configured"}
            </dd>
          </div>
        </dl>
        {campaign.description ? (
          <p className="mt-4 whitespace-pre-wrap text-sm text-neutral-700">
            {campaign.description}
          </p>
        ) : null}
        {campaign.objective ? (
          <p className="mt-2 whitespace-pre-wrap text-sm text-neutral-600">
            Objective: {campaign.objective}
          </p>
        ) : null}
      </SectionCard>

      {canManage ? (
        <CampaignEditForm
          campaignId={campaign.id}
          organisationId={membership.organisationId}
          activationDefinitions={activationDefinitions.map((definition) => ({
            id: definition.id,
            name: definition.name,
          }))}
          initial={{
            name: campaign.name,
            campaignType: campaign.campaignType,
            description: campaign.description,
            objective: campaign.objective,
            status: campaign.status,
            startsAt: campaign.startsAt,
            endsAt: campaign.endsAt,
            targetGeography: campaign.targetGeography,
            budgetAmount: campaign.budgetAmount,
            conversionWindowDays: campaign.conversionWindowDays,
            activationDefinitionId: campaign.activationDefinitionId,
          }}
        />
      ) : null}

      <SectionCard
        title="Campaign sources and tracking links"
        description="Each source has a unique tracked link and QR code. Visits are recorded as observed native events; a visit is never counted as API adoption."
      >
        {canManage ? (
          <div className="mb-5">
            <AddCampaignSourceForm
              campaignId={campaign.id}
              organisationId={membership.organisationId}
            />
          </div>
        ) : null}

        {campaign.sources.length === 0 ? (
          <EmptyState
            title="No sources yet"
            description="Add a source such as LinkedIn, WhatsApp, a community chapter or an event QR code."
          />
        ) : (
          <div className="space-y-4">
            {campaign.sources.map((source) => {
              const trackingUrl = buildTrackingUrl(appUrl, source.sourceSlug);
              return (
                <div
                  key={source.id}
                  className="rounded-lg border border-neutral-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-neutral-900">
                        {source.label}
                        {source.channel ? (
                          <span className="ml-2 text-xs font-normal text-neutral-500">
                            {source.channel}
                          </span>
                        ) : null}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <code className="break-all rounded bg-neutral-100 px-2 py-1 text-xs text-neutral-800">
                          {trackingUrl}
                        </code>
                        <CopyButton value={trackingUrl} label="Copy link" />
                      </div>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-start sm:gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/tracking/${source.sourceSlug}/qr`}
                        alt={`QR code for ${source.label}`}
                        width={96}
                        height={96}
                        className="rounded border border-neutral-200"
                      />
                      <a
                        href={`/api/tracking/${source.sourceSlug}/qr`}
                        download={`${source.sourceSlug}-qr.png`}
                        className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-800 hover:bg-neutral-100"
                      >
                        Download QR
                      </a>
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
                    <div>
                      <dt className="text-xs text-neutral-500">Visits</dt>
                      <dd className="tabular-nums text-neutral-900">
                        {source.visits}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-neutral-500">
                        Registrations
                      </dt>
                      <dd className="tabular-nums text-neutral-900">
                        {source.registrations} ({source.uniqueRegistrations}{" "}
                        unique)
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-neutral-500">Attendance</dt>
                      <dd className="tabular-nums text-neutral-900">
                        {source.attendance}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-neutral-500">
                        Verified activations
                      </dt>
                      <dd className="tabular-nums text-neutral-900">
                        {source.verifiedApiActivations}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-neutral-500">
                        Destination
                      </dt>
                      <dd className="break-all text-xs text-neutral-700">
                        {source.destinationPath ?? "/"}
                      </dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Attribution"
        description="First-touch and last-touch attribution with a configurable conversion window. Registration attribution stays separate from verified API activation."
      >
        <AttributionPanel
          organisationId={membership.organisationId}
          campaignId={campaign.id}
          defaultWindowDays={campaign.conversionWindowDays}
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <ProvenanceBadge
            label="Attribution is descriptive, not causal"
            tone="amber"
          />
          <ProvenanceBadge
            label="Unattributed outcomes are preserved"
          />
          <ProvenanceBadge
            label="Verified activations require a verified integration"
            tone="green"
          />
        </div>
      </SectionCard>
    </div>
  );
}
