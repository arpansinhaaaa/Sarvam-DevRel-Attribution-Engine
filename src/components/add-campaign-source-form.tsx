"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import CopyButton from "@/components/copy-button";

export default function AddCampaignSourceForm({
  campaignId,
  organisationId,
}: {
  campaignId: string;
  organisationId: string;
}) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [channel, setChannel] = useState("");
  const [destinationPath, setDestinationPath] = useState("");
  const [trackingUrl, setTrackingUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setTrackingUrl(null);
    try {
      const response = await fetch(`/api/campaigns/${campaignId}/sources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          label,
          ...(channel.trim() ? { channel: channel.trim() } : {}),
          ...(destinationPath.trim()
            ? { destinationPath: destinationPath.trim() }
            : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not add the campaign source.");
        submittingRef.current = false;
        setPending(false);
        return;
      }
      const body = (await response.json()) as { trackingUrl: string };
      setTrackingUrl(body.trackingUrl);
      setLabel("");
      setChannel("");
      setDestinationPath("");
      submittingRef.current = false;
      setPending(false);
      router.refresh();
    } catch {
      setError("Could not add the campaign source. Check your connection and try again.");
      submittingRef.current = false;
      setPending(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900";
  const labelClass = "block text-xs font-medium text-neutral-700";

  return (
    <div className="space-y-3">
      {trackingUrl ? (
        <div className="rounded-md border border-green-200 bg-green-50 p-3">
          <p className="text-sm font-medium text-green-900">
            Source created. Tracking link:
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-white px-2 py-1 text-xs text-green-900">
              {trackingUrl}
            </code>
            <CopyButton value={trackingUrl} label="Copy link" />
          </div>
        </div>
      ) : null}
      <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-4">
        <div>
          <label htmlFor="source-label" className={labelClass}>
            Source label
          </label>
          <input
            id="source-label"
            type="text"
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. LinkedIn post"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="source-channel" className={labelClass}>
            Channel
          </label>
          <input
            id="source-channel"
            type="text"
            maxLength={60}
            placeholder="e.g. linkedin"
            value={channel}
            onChange={(event) => setChannel(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="source-destination" className={labelClass}>
            Destination path (optional)
          </label>
          <input
            id="source-destination"
            type="text"
            maxLength={500}
            placeholder="/register"
            value={destinationPath}
            onChange={(event) => setDestinationPath(event.target.value)}
            className={inputClass}
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {pending ? "Adding..." : "Add source"}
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
