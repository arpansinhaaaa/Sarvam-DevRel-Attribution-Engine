import { parseCsv } from "@/lib/csv";
import {
  canonicalEventInputSchema,
  type CanonicalEventInput,
} from "@/lib/telemetry";
import {
  IMPORT_FIELDS,
  MAX_IMPORT_ROWS,
  type ColumnMapping,
  type ImportFieldKey,
} from "@/lib/imports-shared";

export type ImportRowError = { rowNumber: number; message: string };
export type MappedImportEvent = {
  rowNumber: number;
  event: CanonicalEventInput;
};

export type ImportMappingResult = {
  events: MappedImportEvent[];
  errors: ImportRowError[];
  totalRows: number;
};

export function parseImportCsv(csvText: string) {
  return parseCsv(csvText, MAX_IMPORT_ROWS);
}

export function sanitiseMapping(
  raw: Record<string, string> | undefined,
): ColumnMapping {
  const mapping: ColumnMapping = {};
  if (!raw) return mapping;
  for (const field of IMPORT_FIELDS) {
    const value = raw[field.key];
    if (typeof value === "string" && value.trim().length > 0) {
      mapping[field.key] = value.trim();
    }
  }
  return mapping;
}

export function mapCsvRows(input: {
  headers: string[];
  rows: string[][];
  mapping: ColumnMapping;
}): ImportMappingResult {
  const headerIndex = new Map(
    input.headers.map((header, index) => [header, index]),
  );
  const events: MappedImportEvent[] = [];
  const errors: ImportRowError[] = [];
  input.rows.forEach((row, index) => {
    const rowNumber = index + 2;
    const get = (key: ImportFieldKey): string => {
      const header = input.mapping[key];
      if (!header) return "";
      const columnIndex = headerIndex.get(header);
      if (columnIndex === undefined) return "";
      return (row[columnIndex] ?? "").trim();
    };
    const eventId = get("event_id");
    if (!eventId) {
      errors.push({ rowNumber, message: "Event ID is required." });
      return;
    }
    const eventName = get("event_name");
    if (!eventName) {
      errors.push({ rowNumber, message: "Event name is required." });
      return;
    }
    const occurredAt = get("occurred_at");
    if (!occurredAt) {
      errors.push({ rowNumber, message: "Occurred at is required." });
      return;
    }
    const environment = get("environment") || "production";
    const metadataRaw = get("metadata");
    let metadata: Record<string, unknown> = {};
    if (metadataRaw) {
      try {
        const parsed = JSON.parse(metadataRaw) as unknown;
        if (
          typeof parsed !== "object" ||
          parsed === null ||
          Array.isArray(parsed)
        ) {
          errors.push({
            rowNumber,
            message: "Metadata must be a JSON object.",
          });
          return;
        }
        metadata = parsed as Record<string, unknown>;
      } catch {
        errors.push({ rowNumber, message: "Metadata is not valid JSON." });
        return;
      }
    }
    const candidate = {
      eventId,
      eventName,
      participantId: get("developer_id") || undefined,
      externalSubjectId: get("external_subject_id") || undefined,
      projectId: get("project_id") || undefined,
      ambassadorId: get("ambassador_id") || undefined,
      campaignId: get("campaign_id") || undefined,
      campaignSourceId: get("campaign_source_id") || undefined,
      eventRecordId: get("event_record_id") || undefined,
      occurredAt,
      environment,
      metadata,
    };
    const parsed = canonicalEventInputSchema.safeParse(candidate);
    if (!parsed.success) {
      errors.push({
        rowNumber,
        message: parsed.error.issues[0]?.message ?? "Invalid event.",
      });
      return;
    }
    events.push({ rowNumber, event: parsed.data });
  });
  return { events, errors, totalRows: input.rows.length };
}
