import Link from "next/link";
import { listEvents } from "@/db/services/events";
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
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
        <h1 className="text-lg font-semibold text-amber-900">
          Your ambassador access is currently {ambassador.status}
        </h1>
        <p className="mt-2 text-sm text-amber-800">
          Contact your programme manager if you believe this is unexpected.
          Status changes are always recorded with a reason.
        </p>
      </div>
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">
          Welcome, {context.user.name}
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Your ambassador profile is{" "}
          {ambassador.status === "active"
            ? "active"
            : "pending onboarding"}
          .
        </p>
      </div>
      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Your events
          </p>
          <p className="mt-1 text-xl font-semibold text-neutral-900">
            {events.length}
          </p>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Awaiting review
          </p>
          <p className="mt-1 text-xl font-semibold text-neutral-900">
            {submitted}
          </p>
        </div>
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Approved or completed
          </p>
          <p className="mt-1 text-xl font-semibold text-neutral-900">
            {approved}
          </p>
        </div>
      </section>
      <section className="rounded-lg border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-900">
          Your workspace
        </h2>
        <p className="mt-2 text-sm text-neutral-600">
          Create and submit events, record registrations and attendance, and
          file event reports with evidence. You can only ever see your own
          events and records, never those of other ambassadors.
        </p>
        <Link
          href="/ambassador/events"
          className="mt-4 inline-block rounded-md bg-neutral-900 px-3 py-2 text-sm font-medium text-white"
        >
          Open your events
        </Link>
      </section>
    </div>
  );
}
