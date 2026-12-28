import Link from "next/link";
import { getAmbassadorProfile } from "@/db/services/ambassadors";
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

  const [events, profile] = await Promise.all([
    listEvents({
      organisationId: ambassador.organisationId,
      ambassadorId: ambassador.id,
    }),
    getAmbassadorProfile({
      ambassadorId: ambassador.id,
      organisationId: ambassador.organisationId,
    }),
  ]);
  const profileIncomplete =
    !profile.stateId || !profile.cityId || !profile.affiliation;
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
      {profileIncomplete ? (
        <Alert tone="warning">
          <h2 className="text-base font-semibold">Complete your profile</h2>
          <p className="mt-1 text-sm">
            Add your state, city and affiliation so programme managers can
            attribute your events and outcomes correctly.
          </p>
          <Link
            href="/ambassador/profile"
            className={`${buttonPrimary} mt-3`}
          >
            Complete profile
          </Link>
        </Alert>
      ) : null}
      <SectionCard
        title="Your workspace"
        description="Create and submit events, record registrations and attendance, and file event reports with evidence. You can only ever see your own events and records, never those of other ambassadors."
      >
        <div className="flex flex-wrap gap-2">
          <Link href="/ambassador/events" className={buttonPrimary}>
            Open your events
          </Link>
          <Link
            href="/ambassador/profile"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Edit profile
          </Link>
        </div>
      </SectionCard>
    </div>
  );
}
