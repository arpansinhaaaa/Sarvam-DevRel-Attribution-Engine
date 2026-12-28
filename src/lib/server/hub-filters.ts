import {
  resolveDateRange,
  type DateRangePreset,
  type ResolvedDateRange,
} from "@/lib/date-range";
import type { HubFilters } from "@/db/services/hub";
import type { AmbassadorStatus } from "@/lib/rbac";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const AMBASSADOR_STATUSES: AmbassadorStatus[] = [
  "pending",
  "active",
  "inactive",
  "suspended",
  "archived",
];

export type HubSearchParams = {
  preset?: string;
  from?: string;
  to?: string;
  stateId?: string;
  cityId?: string;
  collegeId?: string;
  eventType?: string;
  campaignId?: string;
  status?: string;
};

function uuidOrNull(value: string | undefined): string | null {
  if (!value || !UUID_PATTERN.test(value)) return null;
  return value;
}

function textOrNull(value: string | undefined, maxLength = 60): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

export function resolveHubFilters(input: {
  organisationId: string;
  params: HubSearchParams;
  defaultPreset?: DateRangePreset;
}): { dateRange: ResolvedDateRange; filters: HubFilters } {
  const dateRange = resolveDateRange({
    preset: input.params.preset,
    from: input.params.from,
    to: input.params.to,
    defaultPreset: input.defaultPreset,
  });
  const status =
    AMBASSADOR_STATUSES.find((value) => value === input.params.status) ?? null;
  return {
    dateRange,
    filters: {
      organisationId: input.organisationId,
      from: dateRange.from,
      to: dateRange.to,
      stateId: uuidOrNull(input.params.stateId),
      cityId: uuidOrNull(input.params.cityId),
      collegeId: uuidOrNull(input.params.collegeId),
      eventType: textOrNull(input.params.eventType),
      campaignId: uuidOrNull(input.params.campaignId),
      status,
    },
  };
}

export function searchParamsToRecord(
  params: Record<string, string | string[] | undefined>,
): HubSearchParams {
  const get = (key: string): string | undefined => {
    const value = params[key];
    return typeof value === "string" ? value : undefined;
  };
  return {
    preset: get("preset"),
    from: get("from"),
    to: get("to"),
    stateId: get("stateId"),
    cityId: get("cityId"),
    collegeId: get("collegeId"),
    eventType: get("eventType"),
    campaignId: get("campaignId"),
    status: get("status"),
  };
}

/** Serialises the current search params so links can preserve the view. */
export function searchParamsToQuery(
  params: Record<string, string | string[] | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") {
      search.set(key, value);
    } else if (Array.isArray(value)) {
      for (const item of value) search.append(key, item);
    }
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}
