export const DATE_RANGE_PRESETS = [
  { value: "last_30", label: "Last 30 days" },
  { value: "last_90", label: "Last 90 days" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "this_quarter", label: "This quarter" },
  { value: "this_year", label: "This year" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom range" },
] as const;

export type DateRangePreset = (typeof DATE_RANGE_PRESETS)[number]["value"];

const IST_OFFSET_MS = 330 * 60 * 1000;

function istParts(now: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) =>
    Number.parseInt(parts.find((part) => part.type === type)?.value ?? "0", 10);
  return { year: get("year"), month: get("month"), day: get("day") };
}

function startOfDayIst(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day) - IST_OFFSET_MS);
}

function endOfDayIst(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month - 1, day + 1) - IST_OFFSET_MS - 1);
}

function formatIstDateInput(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function parseDateInput(value: string | undefined): {
  year: number;
  month: number;
  day: number;
} | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export type ResolvedDateRange = {
  preset: DateRangePreset;
  from: Date | null;
  to: Date | null;
  label: string;
  fromInput: string;
  toInput: string;
};

/**
 * Resolves dashboard date filters in Asia/Kolkata. Timestamps are stored
 * in UTC; day boundaries are IST midnight to 23:59:59.999.
 */
export function resolveDateRange(input: {
  preset?: string;
  from?: string;
  to?: string;
  defaultPreset?: DateRangePreset;
  now?: Date;
}): ResolvedDateRange {
  const now = input.now ?? new Date();
  const defaultPreset = input.defaultPreset ?? "last_90";
  const preset: DateRangePreset =
    DATE_RANGE_PRESETS.find((item) => item.value === input.preset)?.value ??
    defaultPreset;
  const { year, month } = istParts(now);

  let from: Date | null = null;
  let to: Date | null = null;
  let label = "";

  switch (preset) {
    case "last_30":
      from = new Date(now.getTime() - 30 * 86_400_000);
      to = now;
      label = "Last 30 days";
      break;
    case "last_90":
      from = new Date(now.getTime() - 90 * 86_400_000);
      to = now;
      label = "Last 90 days";
      break;
    case "this_month":
      from = startOfDayIst(year, month, 1);
      to = now;
      label = "This month";
      break;
    case "last_month": {
      const previousMonth = month === 1 ? 12 : month - 1;
      const previousYear = month === 1 ? year - 1 : year;
      const lastDay = new Date(Date.UTC(previousYear, previousMonth, 0)).getUTCDate();
      from = startOfDayIst(previousYear, previousMonth, 1);
      to = endOfDayIst(previousYear, previousMonth, lastDay);
      label = "Last month";
      break;
    }
    case "this_quarter": {
      const quarterStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
      from = startOfDayIst(year, quarterStartMonth, 1);
      to = now;
      label = "This quarter";
      break;
    }
    case "this_year":
      from = startOfDayIst(year, 1, 1);
      to = now;
      label = "This year";
      break;
    case "all":
      from = null;
      to = null;
      label = "All time";
      break;
    case "custom": {
      const parsedFrom = parseDateInput(input.from);
      const parsedTo = parseDateInput(input.to);
      if (parsedFrom && parsedTo) {
        from = startOfDayIst(parsedFrom.year, parsedFrom.month, parsedFrom.day);
        to = endOfDayIst(parsedTo.year, parsedTo.month, parsedTo.day);
        label = "Custom range";
      } else {
        from = new Date(now.getTime() - 90 * 86_400_000);
        to = now;
        label = "Last 90 days";
      }
      break;
    }
  }

  return {
    preset,
    from,
    to,
    label,
    fromInput: from ? formatIstDateInput(from) : "",
    toInput: to ? formatIstDateInput(to) : "",
  };
}

/**
 * Resolves optional YYYY-MM-DD inputs into IST day boundaries. Either side
 * may be omitted. Invalid inputs are ignored.
 */
export function resolveDateBounds(input: {
  from?: string;
  to?: string;
}): { from: Date | null; to: Date | null } {
  const parsedFrom = parseDateInput(input.from);
  const parsedTo = parseDateInput(input.to);
  return {
    from: parsedFrom
      ? startOfDayIst(parsedFrom.year, parsedFrom.month, parsedFrom.day)
      : null,
    to: parsedTo
      ? endOfDayIst(parsedTo.year, parsedTo.month, parsedTo.day)
      : null,
  };
}

/** Builds a query string, omitting empty values. */
export function toQueryString(
  params: Record<string, string | null | undefined>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && value !== "") {
      search.set(key, value);
    }
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
