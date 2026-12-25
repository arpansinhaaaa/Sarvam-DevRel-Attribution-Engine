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
      <section className="rounded-lg border border-neutral-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-neutral-900">
          Your workspace
        </h2>
        <p className="mt-2 text-sm text-neutral-600">
          Your own events, event reports and personal performance will
          appear here in the next build unit. You can only ever see your
          own data, never the records of other ambassadors.
        </p>
      </section>
    </div>
  );
}
