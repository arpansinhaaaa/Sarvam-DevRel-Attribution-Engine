"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function OrganisationSwitcher({
  memberships,
  activeOrganisationId,
}: {
  memberships: Array<{
    organisationId: string;
    organisationName: string;
    role: string;
  }>;
  activeOrganisationId: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const actionRef = useRef(false);

  if (memberships.length === 0) return null;

  if (memberships.length === 1) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-2">
        <p className="truncate text-sm font-medium text-neutral-900">
          {memberships[0].organisationName}
        </p>
        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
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
        className="block text-[11px] font-medium uppercase tracking-wider text-neutral-500"
      >
        Organisation
      </label>
      <select
        id="organisation-switcher"
        value={activeOrganisationId}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value)}
        className="w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-2 text-sm text-neutral-900 outline-none transition-colors focus:border-neutral-900 disabled:opacity-60"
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
      <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
        {activeRole.replaceAll("_", " ")}
      </p>
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
