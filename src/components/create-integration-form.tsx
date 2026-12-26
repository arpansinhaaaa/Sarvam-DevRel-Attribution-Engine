"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import CopyButton from "@/components/copy-button";

const PROVIDERS = [
  { value: "api_usage", label: "API usage connector" },
  { value: "webhook", label: "Universal webhook" },
  { value: "custom", label: "Custom platform connector" },
  { value: "sdk", label: "Developer activity SDK" },
  { value: "cowork", label: "Sarvam CoWork agent" },
  { value: "simulator", label: "Simulated developer platform" },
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
      <p className="text-sm text-neutral-600">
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
        <div className="rounded-md border border-green-200 bg-green-50 p-3">
          <p className="text-sm font-medium text-green-900">
            Integration created. Copy the integration key now; it is shown
            only once.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-white px-2 py-1 text-xs text-green-900">
              {created.secret}
            </code>
            <CopyButton value={created.secret} label="Copy key" />
          </div>
          <Link
            href={`/app/integrations/${created.id}`}
            className="mt-2 inline-block text-sm font-medium text-green-900 underline"
          >
            Open integration setup
          </Link>
        </div>
      ) : null}
      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-3">
        <div>
          <label
            htmlFor="integration-provider"
            className="block text-xs font-medium text-neutral-700"
          >
            Integration type
          </label>
          <select
            id="integration-provider"
            value={provider}
            onChange={(event) => setProvider(event.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
          >
            {PROVIDERS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="integration-name"
            className="block text-xs font-medium text-neutral-700"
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
            className="mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {pending ? "Creating..." : "Create integration"}
          </button>
        </div>
      </form>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
