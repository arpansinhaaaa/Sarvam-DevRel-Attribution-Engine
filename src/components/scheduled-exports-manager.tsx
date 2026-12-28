"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  buttonPrimary,
  buttonSecondary,
  selectClass,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";

export type ScheduledExportItem = {
  id: string;
  dataset: string;
  format: string;
  frequency: string;
  recipients: string[];
  enabled: boolean;
  lastRunAt: string | null;
  nextRunAt: string;
  createdAt: string;
};

export type ExportDatasetOption = {
  key: string;
  label: string;
  format: "csv" | "json";
};

const FREQUENCY_LABELS: Record<string, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

export default function ScheduledExportsManager({
  organisationId,
  initial,
  datasetOptions,
}: {
  organisationId: string;
  initial: ScheduledExportItem[];
  datasetOptions: ExportDatasetOption[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [dataset, setDataset] = useState(
    datasetOptions.find((option) => option.format === "csv")?.key ?? "ambassadors",
  );
  const [frequency, setFrequency] = useState("weekly");
  const [recipients, setRecipients] = useState("");
  const [pending, setPending] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const optionsForFormat = datasetOptions.filter(
    (option) => option.format === format,
  );

  function changeFormat(next: "csv" | "json") {
    setFormat(next);
    const first = datasetOptions.find((option) => option.format === next);
    if (first) setDataset(first.key);
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(
        `/api/organisations/${organisationId}/scheduled-exports`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dataset,
            format,
            frequency,
            recipients: recipients
              .split(/[,\n]/)
              .map((value) => value.trim())
              .filter(Boolean),
          }),
        },
      );
      const body = (await response.json().catch(() => null)) as
        | { error?: string; scheduledExport?: ScheduledExportItem }
        | null;
      if (!response.ok || !body?.scheduledExport) {
        setError(body?.error ?? "Could not create the scheduled export.");
        return;
      }
      setItems((current) => [body.scheduledExport as ScheduledExportItem, ...current]);
      setRecipients("");
      setMessage("Scheduled export created.");
      router.refresh();
    } catch {
      setError(
        "Could not create the scheduled export. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  async function toggleEnabled(item: ScheduledExportItem) {
    setPendingId(item.id);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/scheduled-exports/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          enabled: !item.enabled,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | { error?: string; scheduledExport?: ScheduledExportItem }
        | null;
      if (!response.ok || !body?.scheduledExport) {
        setError(body?.error ?? "Could not update the scheduled export.");
        return;
      }
      setItems((current) =>
        current.map((row) =>
          row.id === item.id ? (body.scheduledExport as ScheduledExportItem) : row,
        ),
      );
      router.refresh();
    } catch {
      setError(
        "Could not update the scheduled export. Check your connection and try again.",
      );
    } finally {
      setPendingId(null);
    }
  }

  async function remove(item: ScheduledExportItem) {
    if (!window.confirm("Delete this scheduled export?")) return;
    setPendingId(item.id);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(
        `/api/scheduled-exports/${item.id}?organisationId=${organisationId}`,
        { method: "DELETE" },
      );
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not delete the scheduled export.");
        return;
      }
      setItems((current) => current.filter((row) => row.id !== item.id));
      setMessage("Scheduled export deleted.");
      router.refresh();
    } catch {
      setError(
        "Could not delete the scheduled export. Check your connection and try again.",
      );
    } finally {
      setPendingId(null);
    }
  }

  const inputClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wide text-ink-muted";

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="scheduled-format" className={labelClass}>
              Format
            </label>
            <select
              id="scheduled-format"
              value={format}
              onChange={(event) =>
                changeFormat(event.target.value === "json" ? "json" : "csv")
              }
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </div>
          <div>
            <label htmlFor="scheduled-dataset" className={labelClass}>
              Dataset
            </label>
            <select
              id="scheduled-dataset"
              value={dataset}
              onChange={(event) => setDataset(event.target.value)}
              className={`mt-1 w-full ${selectClass}`}
            >
              {optionsForFormat.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="scheduled-frequency" className={labelClass}>
              Frequency
            </label>
            <select
              id="scheduled-frequency"
              value={frequency}
              onChange={(event) => setFrequency(event.target.value)}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div>
            <label htmlFor="scheduled-recipients" className={labelClass}>
              Recipients
            </label>
            <input
              id="scheduled-recipients"
              type="text"
              required
              placeholder="owner@company.com, ops@company.com"
              aria-describedby={error ? "scheduled-export-error" : undefined}
              aria-invalid={error ? true : undefined}
              value={recipients}
              onChange={(event) => setRecipients(event.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <p className="text-xs text-ink-muted">
          Separate multiple emails with commas. Emails are sent only when
          notification emails are enabled and Resend is configured.
        </p>
        <button
          type="submit"
          disabled={pending}
          className={buttonPrimary}
        >
          {pending ? "Creating..." : "Create scheduled export"}
        </button>
      </form>

      {error ? (
        <p
          id="scheduled-export-error"
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-md bg-success-bg px-3 py-2 text-sm text-success">
          {message}
        </p>
      ) : null}

      {items.length === 0 ? (
        <p className="text-sm text-ink-muted">
          No scheduled exports yet. Create one above to email a dataset on a
          schedule.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Scheduled exports</caption>
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                <th scope="col" className="py-2 pr-4 font-medium">Dataset</th>
                <th scope="col" className="py-2 pr-4 font-medium">Frequency</th>
                <th scope="col" className="py-2 pr-4 font-medium">Recipients</th>
                <th scope="col" className="py-2 pr-4 font-medium">Next run</th>
                <th scope="col" className="py-2 pr-4 font-medium">Last run</th>
                <th scope="col" className="py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-line align-top">
                  <td className="py-3 pr-4">
                    <p className="font-medium text-ink">
                      {datasetOptions.find((option) => option.key === item.dataset)
                        ?.label ?? item.dataset}
                    </p>
                    <p className="text-xs text-ink-muted uppercase">
                      {item.format}
                    </p>
                  </td>
                  <td className="py-3 pr-4 text-ink">
                    {FREQUENCY_LABELS[item.frequency] ?? item.frequency}
                  </td>
                  <td className="py-3 pr-4 text-xs break-words text-ink-muted">
                    {item.recipients.join(", ")}
                  </td>
                  <td className="py-3 pr-4 text-xs text-ink-muted">
                    {formatDateTime(item.nextRunAt)}
                  </td>
                  <td className="py-3 pr-4 text-xs text-ink-muted">
                    {item.lastRunAt ? formatDateTime(item.lastRunAt) : "Never"}
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={pendingId === item.id}
                        onClick={() => void toggleEnabled(item)}
                        className={buttonSecondary}
                      >
                        {item.enabled ? "Pause" : "Resume"}
                      </button>
                      <button
                        type="button"
                        disabled={pendingId === item.id}
                        onClick={() => void remove(item)}
                        className="min-h-11 rounded-md border border-error/30 px-2.5 py-1 text-xs font-medium text-error hover:bg-error-bg disabled:opacity-60"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
