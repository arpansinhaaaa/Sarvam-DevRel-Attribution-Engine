export const MAX_IMPORT_ROWS = 1000;
export const MAX_IMPORT_BYTES = 1024 * 1024;

export const IMPORT_FIELDS = [
  {
    key: "event_id",
    label: "Event ID",
    required: true,
    hint: "Unique id for each event. Reuse it on retries.",
  },
  {
    key: "event_name",
    label: "Event name",
    required: true,
    hint: "Canonical event name, for example api_key_created.",
  },
  {
    key: "occurred_at",
    label: "Occurred at",
    required: true,
    hint: "ISO datetime, for example 2026-12-26T10:00:00Z.",
  },
  {
    key: "developer_id",
    label: "Developer ID",
    required: false,
    hint: "BuildTrail participant UUID.",
  },
  {
    key: "external_subject_id",
    label: "External subject ID",
    required: false,
    hint: "Your own developer account id.",
  },
  {
    key: "project_id",
    label: "Project ID",
    required: false,
    hint: "Project identifier.",
  },
  {
    key: "ambassador_id",
    label: "Ambassador ID",
    required: false,
    hint: "Ambassador UUID.",
  },
  {
    key: "campaign_id",
    label: "Campaign ID",
    required: false,
    hint: "Campaign UUID.",
  },
  {
    key: "campaign_source_id",
    label: "Campaign source ID",
    required: false,
    hint: "Campaign source UUID.",
  },
  {
    key: "event_record_id",
    label: "Event record ID",
    required: false,
    hint: "Event record UUID.",
  },
  {
    key: "environment",
    label: "Environment",
    required: false,
    hint: "production, staging, development or demo. Defaults to production.",
  },
  {
    key: "metadata",
    label: "Metadata (JSON)",
    required: false,
    hint: "Optional JSON object with allow-listed keys.",
  },
] as const;

export type ImportFieldKey = (typeof IMPORT_FIELDS)[number]["key"];

export type ColumnMapping = Partial<Record<ImportFieldKey, string>>;

const FIELD_ALIASES: Record<ImportFieldKey, string[]> = {
  event_id: ["event_id", "eventid", "id"],
  event_name: ["event_name", "eventname", "name", "event", "type"],
  occurred_at: [
    "occurred_at",
    "occurredat",
    "timestamp",
    "time",
    "date",
    "created_at",
  ],
  developer_id: [
    "developer_id",
    "developerid",
    "participant_id",
    "participantid",
    "developer",
  ],
  external_subject_id: [
    "external_subject_id",
    "externalsubjectid",
    "user_id",
    "userid",
    "subject_id",
    "email",
  ],
  project_id: ["project_id", "projectid", "project"],
  ambassador_id: ["ambassador_id", "ambassadorid", "ambassador"],
  campaign_id: ["campaign_id", "campaignid", "campaign"],
  campaign_source_id: [
    "campaign_source_id",
    "campaignsourceid",
    "source_id",
    "sourceid",
    "source",
  ],
  event_record_id: [
    "event_record_id",
    "eventrecordid",
    "record_id",
    "recordid",
  ],
  environment: ["environment", "env"],
  metadata: ["metadata", "meta", "properties", "extra"],
};

export function normaliseHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export function autoMapColumns(headers: string[]): ColumnMapping {
  const normalised = headers.map((header) => ({
    original: header,
    key: normaliseHeader(header),
  }));
  const mapping: ColumnMapping = {};
  for (const field of IMPORT_FIELDS) {
    for (const alias of FIELD_ALIASES[field.key]) {
      const match = normalised.find((header) => header.key === alias);
      if (match) {
        mapping[field.key] = match.original;
        break;
      }
    }
  }
  return mapping;
}

export const SAMPLE_IMPORT_CSV = `event_id,event_name,occurred_at,external_subject_id,environment,metadata
evt_sample_001,api_key_created,2026-12-20T10:00:00Z,dev_1001,production,"{""product"":""speech""}"
evt_sample_002,first_api_call_succeeded,2026-12-20T10:05:00Z,dev_1001,production,"{""product"":""speech"",""endpoint_category"":""generation""}"
evt_sample_003,api_call_succeeded,2026-12-21T09:30:00Z,dev_1001,production,"{""product"":""speech""}"
evt_sample_004,api_call_failed,2026-12-21T09:35:00Z,dev_1002,production,"{""status"":""error""}"
evt_sample_005,repeated_api_usage,2026-12-22T11:00:00Z,dev_1001,production,"{""product"":""speech""}"
evt_sample_006,project_created,2026-12-23T14:00:00Z,dev_1001,production,"{""product"":""speech""}"
evt_sample_007,project_submitted,2026-12-23T14:10:00Z,dev_1001,production,"{""product"":""speech""}"
`;
