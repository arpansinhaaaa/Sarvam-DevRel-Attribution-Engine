"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  Alert,
  Badge,
  Icon,
  SectionCard,
  buttonGhost,
  buttonPrimary,
  buttonSecondary,
  fieldClass,
  labelClass,
  selectClass,
} from "@/components/ui";
import { parseCsv } from "@/lib/csv";
import { formatEventName } from "@/lib/format";
import {
  IMPORT_FIELDS,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_ROWS,
  SAMPLE_IMPORT_CSV,
  autoMapColumns,
  type ColumnMapping,
  type ImportFieldKey,
} from "@/lib/imports-shared";

type PreviewEvent = {
  rowNumber: number;
  event: {
    eventId: string;
    eventName: string;
    occurredAt: string;
    externalSubjectId?: string;
    participantId?: string;
  };
};

type PreviewResult = {
  headers: string[];
  rowCount: number;
  truncated: boolean;
  mapping: ColumnMapping;
  validCount: number;
  errorCount: number;
  preview: PreviewEvent[];
  errors: Array<{ rowNumber: number; message: string }>;
};

type ImportResult = {
  batchId: string;
  status: string;
  accepted: number;
  duplicates: number;
  rejected: Array<{ eventId: string; reason: string }>;
  rowErrors: Array<{ rowNumber: number; message: string }>;
};

export default function CsvImportPanel({
  organisationId,
  canManage,
}: {
  organisationId: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [filename, setFilename] = useState("");
  const [csvText, setCsvText] = useState("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const actionRef = useRef(false);

  if (!canManage) {
    return (
      <p className="text-sm text-ink-muted">
        Only organisation owners, admins and managers can import data.
      </p>
    );
  }

  async function handleFile(file: File | undefined) {
    setError(null);
    setMessage(null);
    setPreview(null);
    setResult(null);
    if (!file) return;
    if (
      !file.name.toLowerCase().endsWith(".csv") &&
      file.type !== "text/csv"
    ) {
      setError("Choose a CSV file.");
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setError("The CSV file must be 1 MB or smaller.");
      return;
    }
    const text = await file.text();
    const parsed = parseCsv(text, MAX_IMPORT_ROWS);
    if (parsed.headers.length === 0) {
      setError("The CSV file has no header row.");
      return;
    }
    if (new Set(parsed.headers).size !== parsed.headers.length) {
      setError("CSV headers must be unique.");
      return;
    }
    setFilename(file.name);
    setCsvText(text);
    setHeaders(parsed.headers);
    setRowCount(parsed.rowCount);
    setTruncated(parsed.truncated);
    setMapping(autoMapColumns(parsed.headers));
  }

  function updateMapping(key: ImportFieldKey, value: string) {
    setMapping((current) => {
      const next = { ...current };
      if (value) next[key] = value;
      else delete next[key];
      return next;
    });
  }

  function clearFile() {
    setFilename("");
    setCsvText("");
    setHeaders([]);
    setRowCount(0);
    setTruncated(false);
    setMapping({});
    setPreview(null);
    setResult(null);
    setError(null);
    setMessage(null);
  }

  function downloadSample() {
    const blob = new Blob([SAMPLE_IMPORT_CSV], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "buildtrail-sample-events.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function runPreview() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("preview");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/imports/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          filename,
          csvText,
          mapping,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | (PreviewResult & { error?: string })
        | null;
      if (!response.ok || !body) {
        setError(body?.error ?? "Could not preview the CSV file.");
        return;
      }
      setPreview(body);
    } catch {
      setError("Could not preview the CSV file. Check your connection and try again.");
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  async function runImport() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("import");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/imports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          filename,
          csvText,
          mapping,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | (ImportResult & { error?: string })
        | null;
      if (!response.ok || !body) {
        setError(body?.error ?? "Could not import the CSV file.");
        return;
      }
      setResult(body);
      setMessage(
        `Import finished: ${body.accepted} imported, ${body.duplicates} duplicates, ${body.rejected.length + body.rowErrors.length} rejected.`,
      );
      router.refresh();
    } catch {
      setError("Could not import the CSV file. Check your connection and try again.");
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  return (
    <div className="space-y-6">
      <SectionCard
        title="Upload a CSV file"
        description="Import historical events with imported provenance. Imported events never count as verified integration events."
        actions={
          <button
            type="button"
            onClick={downloadSample}
            className={buttonSecondary}
          >
            <Icon name="download" size={16} /> Download sample CSV
          </button>
        }
      >
        <div className="space-y-3">
          <div>
            <label htmlFor="csv-file" className={labelClass}>
              Choose a CSV file
            </label>
            <input
              id="csv-file"
              type="file"
              accept=".csv,text/csv"
              aria-describedby={error ? "csv-import-error" : undefined}
              aria-invalid={error ? true : undefined}
              onChange={(event) => void handleFile(event.target.files?.[0])}
              className={`${fieldClass} mt-1 py-2 file:mr-3 file:cursor-pointer file:rounded-control file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-indigo`}
            />
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              Maximum 1 MB and {MAX_IMPORT_ROWS} rows. The file stays in your
              browser until you preview or import it.
            </p>
          </div>
          {filename ? (
            <div className="flex flex-wrap items-center gap-2 rounded-panel border border-border bg-page px-3 py-2 text-sm">
              <span className="font-semibold text-ink">{filename}</span>
              <span className="text-ink-muted">
                {rowCount} row{rowCount === 1 ? "" : "s"}
              </span>
              {truncated ? (
                <Badge state="warning">Truncated to {MAX_IMPORT_ROWS} rows</Badge>
              ) : null}
              <button
                type="button"
                onClick={clearFile}
                className={`${buttonGhost} ml-auto`}
              >
                Clear
              </button>
            </div>
          ) : null}
        </div>
      </SectionCard>

      {headers.length > 0 ? (
        <SectionCard
          title="Map columns"
          description="Match your CSV columns to BuildTrail event fields. Required fields are marked with an asterisk."
        >
          <div className="grid gap-3 md:grid-cols-2">
            {IMPORT_FIELDS.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`mapping-${field.key}`}
                  className={labelClass}
                >
                  {field.label}
                  {field.required ? (
                    <span className="ml-1 text-error" aria-hidden="true">
                      *
                    </span>
                  ) : null}
                </label>
                <select
                  id={`mapping-${field.key}`}
                  value={mapping[field.key] ?? ""}
                  onChange={(event) =>
                    updateMapping(field.key, event.target.value)
                  }
                  className={`mt-1 ${selectClass}`}
                >
                  <option value="">Not mapped</option>
                  {headers.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {field.hint}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => void runPreview()}
              className={buttonSecondary}
            >
              {pending === "preview" ? "Checking..." : "Preview and validate"}
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => void runImport()}
              className={buttonPrimary}
            >
              {pending === "import" ? "Importing..." : "Import valid rows"}
            </button>
          </div>
        </SectionCard>
      ) : null}

      {error ? (
        <Alert tone="danger" id="csv-import-error">
          {error}
        </Alert>
      ) : null}
      {message ? <Alert tone="success">{message}</Alert> : null}

      {preview ? (
        <SectionCard
          title="Preview"
          description={`${preview.validCount} valid row${preview.validCount === 1 ? "" : "s"} and ${preview.errorCount} row${preview.errorCount === 1 ? "" : "s"} with errors.`}
        >
          {preview.preview.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <caption className="sr-only">CSV import preview</caption>
                <thead>
                  <tr className="border-y border-line bg-page text-muted">
                    <th scope="col" className="px-4 py-3 font-medium">Row</th>
                    <th scope="col" className="px-4 py-3 font-medium">Event ID</th>
                    <th scope="col" className="px-4 py-3 font-medium">Event name</th>
                    <th scope="col" className="px-4 py-3 font-medium">Occurred at</th>
                    <th scope="col" className="px-4 py-3 font-medium">External subject</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {preview.preview.map((item) => (
                    <tr key={item.rowNumber} className="hover:bg-page">
                      <td className="px-4 py-3 text-ink-muted">
                        {item.rowNumber}
                      </td>
                      <td className="px-4 py-3 break-all text-xs text-ink">
                        {item.event.eventId}
                      </td>
                      <td className="px-4 py-3 font-medium text-ink">
                        {formatEventName(item.event.eventName)}
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {item.event.occurredAt}
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {item.event.externalSubjectId ?? "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {preview.errors.length > 0 ? (
            <div className="mt-4">
              <p className="text-sm font-semibold text-error">
                Rows with errors
              </p>
              <ul className="mt-2 space-y-1 text-sm text-ink-muted">
                {preview.errors.map((item) => (
                  <li key={`${item.rowNumber}-${item.message}`}>
                    Row {item.rowNumber}: {item.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </SectionCard>
      ) : null}

      {result ? (
        <SectionCard
          title="Import result"
          description="Imported events keep imported provenance and are excluded from verified integration counts."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-panel border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Imported
              </p>
              <p className="mt-1 font-heading text-2xl font-semibold text-ink">
                {result.accepted}
              </p>
            </div>
            <div className="rounded-panel border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Duplicates
              </p>
              <p className="mt-1 font-heading text-2xl font-semibold text-ink">
                {result.duplicates}
              </p>
            </div>
            <div className="rounded-panel border border-border bg-surface p-4 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Rejected
              </p>
              <p className="mt-1 font-heading text-2xl font-semibold text-ink">
                {result.rejected.length + result.rowErrors.length}
              </p>
            </div>
          </div>
          {result.rowErrors.length > 0 ? (
            <div className="mt-4">
              <p className="text-sm font-semibold text-error">Row errors</p>
              <ul className="mt-2 space-y-1 text-sm text-ink-muted">
                {result.rowErrors.map((item) => (
                  <li key={`${item.rowNumber}-${item.message}`}>
                    Row {item.rowNumber}: {item.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {result.rejected.length > 0 ? (
            <div className="mt-4">
              <p className="text-sm font-semibold text-error">
                Rejected events
              </p>
              <ul className="mt-2 space-y-1 text-sm text-ink-muted">
                {result.rejected.map((item) => (
                  <li key={`${item.eventId}-${item.reason}`}>
                    {item.eventId}: {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/app" className={buttonSecondary}>
              Open Overview
            </Link>
            <Link href="/app/analytics" className={buttonSecondary}>
              Open Analytics
            </Link>
          </div>
        </SectionCard>
      ) : null}
    </div>
  );
}
