"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import CopyButton from "@/components/copy-button";

const PROVIDERS = [
  {
    value: "api_usage",
    label: "API usage connector",
    hint: "Best for most companies. Send signed events for API keys, calls and projects.",
  },
  {
    value: "webhook",
    label: "Universal webhook",
    hint: "Send any canonical event from any backend.",
  },
  {
    value: "custom",
    label: "Custom platform connector",
    hint: "Bring your own adapter. The full custom adapter is coming soon; use the universal webhook for now.",
  },
  {
    value: "sdk",
    label: "Developer activity SDK",
    hint: "Use the TypeScript SDK on your server. It signs and retries for you.",
  },
  {
    value: "cowork",
    label: "Sarvam CoWork agent",
    hint: "Let a Sarvam CoWork agent draft weekly reports and post results back.",
  },
  {
    value: "simulator",
    label: "Simulated developer platform",
    hint: "Generate a demo journey. Simulated events are labelled and excluded from reports.",
  },
] as const;

export default function CreateIntegrationForm({
  organisationId,
  canManage,
}: {
  organisationId: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [provider, setProvider] = useState("api_usage");
  const [name, setName] = useState("");
  const [created, setCreated] = useState<{
    id: string;
    secret: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  if (!canManage) {
    return (
      <p className="text-sm text-ink-muted">
        Only organisation owners and admins can create integrations.
      </p>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setCreated(null);
    try {
      const response = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, provider, name }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not create the integration.");
        return;
      }
      const body = (await response.json()) as { id: string; secret: string };
      setCreated(body);
      setName("");
      router.refresh();
    } catch {
      setError(
        "Could not create the integration. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {created ? (
        <div className="rounded-md border border-success/25 bg-success-bg p-3">
          <p className="text-sm font-medium text-success">
            Integration created. Copy the integration key now; it is shown
            only once.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-surface px-2 py-1 text-xs text-success">
              {created.secret}
            </code>
            <CopyButton value={created.secret} label="Copy key" />
          </div>
          <Link
            href={`/app/integrations/${created.id}`}
            className="mt-2 inline-block text-sm font-medium text-success underline"
          >
            Open integration setup
          </Link>
        </div>
      ) : null}
      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="integration-provider"
            className="block text-xs font-medium text-ink"
          >
            Integration type
          </label>
          <select
            id="integration-provider"
            value={provider}
            onChange={(event) => setProvider(event.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
          >
            {PROVIDERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {PROVIDERS.find((item) => item.value === provider)?.hint}
          </p>
        </div>
        <div>
          <label
            htmlFor="integration-name"
            className="block text-xs font-medium text-ink"
          >
            Name
          </label>
          <input
            id="integration-name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. Production API gateway"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand disabled:opacity-60"
          >
            {pending ? "Creating..." : "Create integration"}
          </button>
        </div>
      </form>
      {error ? (
        <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
