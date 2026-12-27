import ReferralGraphView from "@/components/referral-graph-view";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@/components/ui";
import { getReferralGraph } from "@/db/services/referrals";
import { formatNumber } from "@/lib/format";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function ReferralsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Referrals" />;
  }

  const graph = await getReferralGraph({
    organisationId: membership.organisationId,
  });

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Referral graph"
        description="See who referred whom and which referrals activated, built verified projects or were retained. Connections come only from a referral link, a tracked link or a declared referral."
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Referrals"
          value={formatNumber(graph.summary.referrals)}
        />
        <StatCard
          label="Activated referrals"
          value={formatNumber(graph.summary.activatedReferrals)}
          hint="Verified API activation"
        />
        <StatCard
          label="Verified builders"
          value={formatNumber(graph.summary.verifiedBuilderReferrals)}
          hint="Approved project submission"
        />
        <StatCard
          label="Retained referrals"
          value={formatNumber(graph.summary.retainedReferrals)}
          hint="Activity after the retention window"
        />
      </section>

      <SectionCard
        title="Who referred whom"
        description="Ambassadors and developers on the left, referred developers on the right. Outcome badges use the active activation blueprint."
      >
        {graph.edges.length === 0 ? (
          <EmptyState
            title="No referrals recorded yet"
            description="Share a registration link with ?ref=<ambassador or developer id>, or declare a referral from a developer profile."
          />
        ) : (
          <ReferralGraphView graph={graph} />
        )}
      </SectionCard>
    </div>
  );
}
