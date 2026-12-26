import { decryptSecret, encryptSecret } from "@/lib/crypto";
import {
  CANONICAL_EVENT_NAMES,
  canonicalEventInputSchema,
  generateEventId,
  type CanonicalEventInput,
  type CanonicalEventName,
} from "@/lib/telemetry";

export type ConnectorAuthType = "signature" | "bearer";

export type ConnectorAuthConfig = {
  type: ConnectorAuthType;
  /** Bearer token, stored encrypted. Never returned to the client. */
  token?: string;
};

export type ConnectorEventMapping = {
  externalEventName: string;
  canonicalEventName: CanonicalEventName;
};

export type CustomConnectorConfig = {
  auth: ConnectorAuthConfig;
  eventMappings: ConnectorEventMapping[];
};

export type SanitisedCustomConnectorConfig = {
  auth: { type: ConnectorAuthType; hasToken: boolean };
  eventMappings: ConnectorEventMapping[];
};

export const DEFAULT_CUSTOM_EVENT_MAPPINGS: ConnectorEventMapping[] = [
  {
    externalEventName: "api_key_created",
    canonicalEventName: "api_key_created",
  },
  {
    externalEventName: "first_api_call_succeeded",
    canonicalEventName: "first_api_call_succeeded",
  },
  {
    externalEventName: "api_call_succeeded",
    canonicalEventName: "api_call_succeeded",
  },
  {
    externalEventName: "api_call_failed",
    canonicalEventName: "api_call_failed",
  },
  {
    externalEventName: "repeated_api_usage",
    canonicalEventName: "repeated_api_usage",
  },
  {
    externalEventName: "project_created",
    canonicalEventName: "project_created",
  },
  {
    externalEventName: "project_submitted",
    canonicalEventName: "project_submitted",
  },
];

export function defaultCustomConnectorConfig(): CustomConnectorConfig {
  return {
    auth: { type: "signature" },
    eventMappings: DEFAULT_CUSTOM_EVENT_MAPPINGS.map((mapping) => ({
      ...mapping,
    })),
  };
}

export function sanitiseCustomConnectorConfig(
  config: CustomConnectorConfig,
): SanitisedCustomConnectorConfig {
  return {
    auth: {
      type: config.auth.type,
      hasToken: Boolean(config.auth.token),
    },
    eventMappings: config.eventMappings.map((mapping) => ({ ...mapping })),
  };
}

export function encryptCustomConnectorConfig(
  config: CustomConnectorConfig,
): string {
  return encryptSecret(JSON.stringify(config));
}

export function decryptCustomConnectorConfig(
  value: string | null,
): CustomConnectorConfig | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(decryptSecret(value)) as Partial<CustomConnectorConfig>;
    const authType: ConnectorAuthType =
      parsed.auth?.type === "bearer" ? "bearer" : "signature";
    const token =
      typeof parsed.auth?.token === "string" && parsed.auth.token.length > 0
        ? parsed.auth.token
        : undefined;
    const eventMappings = Array.isArray(parsed.eventMappings)
      ? parsed.eventMappings.filter(
          (mapping): mapping is ConnectorEventMapping =>
            typeof mapping?.externalEventName === "string" &&
            mapping.externalEventName.trim().length > 0 &&
            typeof mapping?.canonicalEventName === "string" &&
            (CANONICAL_EVENT_NAMES as readonly string[]).includes(
              mapping.canonicalEventName,
            ),
        )
      : [];
    return {
      auth: { type: authType, ...(token ? { token } : {}) },
      eventMappings,
    };
  } catch {
    return null;
  }
}

export function resolveCustomConnectorConfig(
  value: string | null,
): CustomConnectorConfig {
  return decryptCustomConnectorConfig(value) ?? defaultCustomConnectorConfig();
}

export class ConnectorMappingError extends Error {}
export class ConnectorValidationError extends Error {}

export interface CustomConnectorAdapter {
  id: string;
  name: string;
  description: string;
  normalise(input: {
    payload: unknown;
    config: CustomConnectorConfig;
    organisationId: string;
  }): CanonicalEventInput[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function readString(
  record: Record<string, unknown>,
  keys: string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
}

/**
 * Generic custom adapter. It maps an external event name to a canonical
 * event name using the saved event mapping, then validates the result with
 * the same canonical event schema used by every other integration.
 */
export const genericCustomAdapter: CustomConnectorAdapter = {
  id: "generic",
  name: "Generic custom adapter",
  description:
    "Maps external event names to canonical events using the saved event mapping.",
  normalise({ payload, config }) {
    const root = asRecord(payload);
    if (!root) {
      throw new ConnectorValidationError("Payload must be a JSON object.");
    }
    const items = Array.isArray(root.events) ? root.events : [root];
    if (items.length === 0) {
      throw new ConnectorValidationError(
        "Payload must contain at least one event.",
      );
    }
    if (items.length > 100) {
      throw new ConnectorValidationError(
        "Payload may contain at most 100 events.",
      );
    }
    const mappingByExternal = new Map(
      config.eventMappings.map((mapping) => [
        mapping.externalEventName,
        mapping.canonicalEventName,
      ]),
    );
    const events: CanonicalEventInput[] = [];
    items.forEach((item, index) => {
      const record = asRecord(item);
      if (!record) {
        throw new ConnectorValidationError(
          `Event ${index + 1} must be a JSON object.`,
        );
      }
      const externalEventName = readString(record, [
        "event",
        "event_name",
        "eventName",
        "type",
      ]);
      if (!externalEventName) {
        throw new ConnectorMappingError(
          `Event ${index + 1} is missing an event name.`,
        );
      }
      const canonicalEventName = mappingByExternal.get(externalEventName);
      if (!canonicalEventName) {
        throw new ConnectorMappingError(
          `No mapping for external event "${externalEventName}". Add it in the connector configuration.`,
        );
      }
      const metadataRecord =
        record.metadata === undefined ? {} : asRecord(record.metadata);
      if (!metadataRecord) {
        throw new ConnectorValidationError(
          `Event ${index + 1}: metadata must be a JSON object.`,
        );
      }
      const metadata = metadataRecord;
      const candidate = {
        eventId:
          readString(record, ["event_id", "eventId", "id"]) ??
          generateEventId("custom"),
        eventName: canonicalEventName,
        participantId: readString(record, [
          "developer_id",
          "developerId",
          "participant_id",
          "participantId",
        ]),
        externalSubjectId: readString(record, [
          "external_subject_id",
          "externalSubjectId",
          "user_id",
          "userId",
        ]),
        projectId: readString(record, ["project_id", "projectId"]),
        ambassadorId: readString(record, ["ambassador_id", "ambassadorId"]),
        campaignId: readString(record, ["campaign_id", "campaignId"]),
        campaignSourceId: readString(record, [
          "campaign_source_id",
          "campaignSourceId",
        ]),
        eventRecordId: readString(record, [
          "event_record_id",
          "eventRecordId",
        ]),
        occurredAt:
          readString(record, ["occurred_at", "occurredAt", "timestamp"]) ??
          new Date().toISOString(),
        environment: readString(record, ["environment"]) ?? "production",
        metadata,
      };
      const parsed = canonicalEventInputSchema.safeParse(candidate);
      if (!parsed.success) {
        throw new ConnectorValidationError(
          `Event ${index + 1}: ${parsed.error.issues[0]?.message ?? "Invalid event."}`,
        );
      }
      events.push(parsed.data);
    });
    return events;
  },
};

export const CONNECTOR_ADAPTERS: CustomConnectorAdapter[] = [
  genericCustomAdapter,
];

export function getConnectorAdapter(id = "generic"): CustomConnectorAdapter {
  const adapter = CONNECTOR_ADAPTERS.find((item) => item.id === id);
  if (!adapter) {
    throw new ConnectorValidationError(`Unknown connector adapter "${id}".`);
  }
  return adapter;
}
