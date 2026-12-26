import Link from "next/link";
import { listEvents } from "@/db/services/events";
import {
  Alert,
  PageHeader,
  SectionCard,
  StatCard,
  buttonPrimary,
} from "@/components/ui";
import { ambassadorWorkspaceAccess } from "@/lib/rbac";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AmbassadorHomePage() {
  const context = await getWorkspaceContextCached();
  if (!context || !context.ambassador) {
    return null;
  }

  const ambassador = context.ambassador;

  if (!ambassadorWorkspaceAccess(ambassador.status)) {
    return (
      <Alert tone="warning">
        <h1 className="text-lg font-semibold">
          Your ambassador access is currently {ambassador.status}
        </h1>
        <p className="mt-2 text-sm">
          Contact your programme manager if you believe this is unexpected.
          Status changes are always recorded with a reason.
        </p>
      </Alert>
    );
  }

  const events = await listEvents({
    organisationId: ambassador.organisationId,
    ambassadorId: ambassador.id,
  });
  const submitted = events.filter(
    (event) => event.status === "submitted",
  ).length;
  const approved = events.filter(
    (event) => event.status === "approved" || event.status === "completed",
  ).length;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          BuildTrail ambassador workspace
        </p>
        <div className="mt-2">
          <PageHeader
            title={`Welcome, ${context.user.name}`}
            description={`Your ambassador profile is ${
              ambassador.status === "active" ? "active" : "pending onboarding"
            }.`}
          />
        </div>
      </div>
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Your events" value={events.length} />
        <StatCard label="Awaiting review" value={submitted} />
        <StatCard label="Approved or completed" value={approved} />
      </section>
      <SectionCard
        title="Your workspace"
        description="Create and submit events, record registrations and attendance, and file event reports with evidence. You can only ever see your own events and records, never those of other ambassadors."
      >
        <Link href="/ambassador/events" className={buttonPrimary}>
          Open your events
        </Link>
      </SectionCard>
    </div>
  );
}
