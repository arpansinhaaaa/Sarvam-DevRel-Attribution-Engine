"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function OrganisationSwitcher({
  memberships,
  activeOrganisationId,
  labels,
}: {
  memberships: Array<{
    organisationId: string;
    organisationName: string;
    role: string;
  }>;
  activeOrganisationId: string;
  labels?: { organisation?: string };
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const actionRef = useRef(false);

  if (memberships.length === 0) return null;

  if (memberships.length === 1) {
    return (
      <div className="rounded-control border border-border bg-surface-subtle px-2.5 py-2">
        <p className="truncate text-sm font-medium text-ink">
          {memberships[0].organisationName}
        </p>
        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          {memberships[0].role.replaceAll("_", " ")}
        </p>
      </div>
    );
  }

  const activeRole =
    memberships.find(
      (membership) => membership.organisationId === activeOrganisationId,
    )?.role ?? memberships[0].role;

  async function handleChange(organisationId: string) {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/organisations/active", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not switch organisation.");
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not switch organisation. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-1">
      <label
        htmlFor="organisation-switcher"
        className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted"
      >
        {labels?.organisation ?? "Organisation"}
      </label>
      <select
        id="organisation-switcher"
        value={activeOrganisationId}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value)}
        className="min-h-11 w-full rounded-control border border-border bg-surface px-2.5 py-2 text-sm text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
      >
        {memberships.map((membership) => (
          <option
            key={membership.organisationId}
            value={membership.organisationId}
          >
            {membership.organisationName}
          </option>
        ))}
      </select>
      <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
        {activeRole.replaceAll("_", " ")}
      </p>
      {error ? <p className="text-xs text-error">{error}</p> : null}
    </div>
  );
}
