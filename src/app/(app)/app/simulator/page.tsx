import SimulatorPanel from "@/components/simulator-panel";
import {
  EmptyState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
} from "@/components/ui";
import { listCampaigns, listSourceOptions } from "@/db/services/campaigns";
import { listEvents } from "@/db/services/events";
import { listAmbassadorOptions } from "@/db/services/geography";
import { listRecentEvents } from "@/db/services/telemetry";
import { formatDateTime } from "@/lib/format";
import { canManageProgramme } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function SimulatorPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">
          Simulated developer platform
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
    );
  }

  const [campaigns, sources, ambassadors, events, simulatedEvents] =
    await Promise.all([
      listCampaigns({ organisationId: membership.organisationId }),
      listSourceOptions(membership.organisationId),
      listAmbassadorOptions(membership.organisationId),
      listEvents({ organisationId: membership.organisationId, limit: 100 }),
      listRecentEvents({
        organisationId: membership.organisationId,
        sourceType: "simulated",
        limit: 25,
      }),
    ]);
  const canManage = canManageProgramme(membership.role);

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Simulated developer platform"
        description="Generate realistic developer activity through the same canonical event pipeline used by real integrations. Every simulated event is stored with source_type=simulated and verification_status=simulated, visibly labelled and excluded from production reports."
      />

      <div className="flex flex-wrap gap-2">
        <ProvenanceBadge label="Simulated demo data" tone="amber" />
        <ProvenanceBadge label="Never counted as verified API activation" />
        <ProvenanceBadge label="Excluded from production reports" />
      </div>

      <SectionCard
        title="Run a simulation"
        description="A full journey creates a developer, account, API key, failed call, first successful call, repeated usage, project creation, project submission and a return visit."
      >
        {canManage ? (
          <SimulatorPanel
            organisationId={membership.organisationId}
            campaigns={campaigns.map((campaign) => ({
              id: campaign.id,
              name: campaign.name,
            }))}
            sources={sources}
            ambassadors={ambassadors.map((ambassador) => ({
              id: ambassador.id,
              displayName: ambassador.displayName,
            }))}
            events={events.map((event) => ({
              id: event.id,
              name: event.name,
              status: event.status,
            }))}
          />
        ) : (
          <p className="text-sm text-neutral-600">
            Only organisation owners, admins and DevRel managers can run the
            simulator.
          </p>
        )}
      </SectionCard>

      <SectionCard
        title="Recent simulated events"
        description="These records are labelled simulated everywhere they appear."
      >
        {simulatedEvents.length === 0 ? (
          <EmptyState
            title="No simulated events yet"
            description="Run a simulation above to see events flow through the canonical pipeline."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Event</th>
                  <th className="py-2 pr-4 font-medium">Developer</th>
                  <th className="py-2 pr-4 font-medium">Campaign / source</th>
                  <th className="py-2 pr-4 font-medium">Provenance</th>
                  <th className="py-2 font-medium">Occurred</th>
                </tr>
              </thead>
              <tbody>
                {simulatedEvents.map((event) => (
                  <tr
                    key={event.id}
                    className="border-b border-neutral-100 align-top"
                  >
                    <td className="py-2 pr-4 font-medium text-neutral-900">
                      {event.eventName}
                    </td>
                    <td className="py-2 pr-4 text-neutral-600">
                      {event.participantName ?? "-"}
                    </td>
                    <td className="py-2 pr-4 text-neutral-600">
                      {[event.campaignName, event.sourceLabel]
                        .filter(Boolean)
                        .join(" / ") || "-"}
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex flex-wrap gap-1">
                        <ProvenanceBadge label={event.sourceType} tone="amber" />
                        <ProvenanceBadge
                          label={event.verificationStatus}
                          tone="amber"
                        />
                      </div>
                    </td>
                    <td className="py-2 text-neutral-600">
                      {formatDateTime(event.occurredAt)}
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
