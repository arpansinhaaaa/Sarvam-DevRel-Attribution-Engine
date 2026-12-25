import Link from "next/link";
import EvidenceGraphView from "@/components/evidence-graph-view";
import {
  EmptyState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@/components/ui";
import { listCampaigns } from "@/db/services/campaigns";
import { listParticipants } from "@/db/services/events";
import {
  EvidenceGraphNotFoundError,
  getEvidenceGraph,
} from "@/db/services/evidence-graph";
import { formatDateTime, formatNumber } from "@/lib/format";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function EvidenceGraphPage({
  searchParams,
}: {
  searchParams: Promise<{ participantId?: string; campaignId?: string }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">
          Evidence Graph
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
    );
  }

  const params = await searchParams;
  const participantId = params.participantId?.trim() || null;
  const campaignId = params.campaignId?.trim() || null;

  if (participantId || campaignId) {
    try {
      const graph = await getEvidenceGraph({
        organisationId: membership.organisationId,
        participantId,
        campaignId,
      });
      return (
        <div className="max-w-6xl space-y-8">
          <PageHeader
            title={`Evidence Graph: ${graph.focus.label}`}
            description="Connections come only from stored records. Click a connection line to see the evidence that proves it."
            actions={
              <Link
                href="/app/evidence-graph"
                className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
              >
                Back to picker
              </Link>
            }
          />

          <section className="grid grid-cols-3 gap-3">
            <StatCard
              label="Nodes"
              value={formatNumber(graph.summary.nodeCount)}
            />
            <StatCard
              label="Connections"
              value={formatNumber(graph.summary.edgeCount)}
            />
            <StatCard
              label="Simulated connections"
              value={formatNumber(graph.summary.simulatedEdges)}
            />
          </section>

          {graph.summary.simulatedEdges > 0 ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {graph.summary.simulatedEdges} connection(s) are simulated demo
              data. They are labelled and excluded from production reports.
            </p>
          ) : null}

          <SectionCard
            title="Stored relationships"
            description="Campaign → source → developer → API event, repository or project → outcome."
          >
            {graph.nodes.length === 0 ? (
              <EmptyState
                title="No stored relationships yet"
                description="Once this developer or campaign has registrations, API events, repositories or project submissions, the graph appears here."
              />
            ) : (
              <EvidenceGraphView graph={graph} />
            )}
          </SectionCard>
        </div>
      );
    } catch (error) {
      if (!(error instanceof EvidenceGraphNotFoundError)) throw error;
    }
  }

  const [participants, campaigns] = await Promise.all([
    listParticipants(membership.organisationId),
    listCampaigns({ organisationId: membership.organisationId }),
  ]);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Attribution Evidence Graph"
        description={`${membership.organisationName} · Pick a developer or campaign to see how stored records connect. Unsupported relationships are never invented.`}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="By developer"
          description="Campaign discovery, API events, repositories and project outcomes for one developer."
        >
          {participants.length === 0 ? (
            <EmptyState
              title="No developers yet"
              description="Add participants through event registrations, imports or the simulator."
            />
          ) : (
            <ul className="divide-y divide-neutral-100">
              {participants.slice(0, 50).map((participant) => (
                <li
                  key={participant.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      {participant.displayName ?? "Unnamed developer"}
                    </p>
                    <p className="text-xs text-neutral-500">
                      Added {formatDateTime(participant.createdAt)}
                    </p>
                  </div>
                  <Link
                    href={`/app/evidence-graph?participantId=${participant.id}`}
                    className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    View graph
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="By campaign"
          description="Sources, developers, API events and outcomes attributed to one campaign."
        >
          {campaigns.length === 0 ? (
            <EmptyState
              title="No campaigns yet"
              description="Create a campaign to see its attribution evidence graph."
            />
          ) : (
            <ul className="divide-y divide-neutral-100">
              {campaigns.slice(0, 50).map((campaign) => (
                <li
                  key={campaign.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      {campaign.name}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {campaign.status.replaceAll("_", " ")} ·{" "}
                      {campaign.registrations} registrations
                    </p>
                  </div>
                  <Link
                    href={`/app/evidence-graph?campaignId=${campaign.id}`}
                    className="rounded-md border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    View graph
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
