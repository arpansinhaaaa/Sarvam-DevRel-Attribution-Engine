const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const numberFormatter = new Intl.NumberFormat("en-IN");

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "-";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "-";
  return dateFormatter.format(value);
}

export function formatDateTime(
  date: Date | string | null | undefined,
): string {
  if (!date) return "-";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "-";
  return dateTimeFormatter.format(value);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "-";
  return numberFormatter.format(value);
}

/** Formats a 0-1 ratio as a percentage; null means no denominator. */
export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return "-";
  return `${Math.round(value * 1000) / 10}%`;
}

/** Calendar month key (YYYY-MM) in Asia/Kolkata. */
export function monthKeyInIndia(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "0000";
  const month = parts.find((part) => part.type === "month")?.value ?? "00";
  return `${year}-${month}`;
}

/** Calendar quarter key (YYYY-Qn) in Asia/Kolkata. */
export function quarterKeyInIndia(date: Date): string {
  const monthKey = monthKeyInIndia(date);
  const [year, month] = monthKey.split("-");
  const quarter = Math.floor((Number.parseInt(month, 10) - 1) / 3) + 1;
  return `${year}-Q${quarter}`;
}

/** Converts a datetime-local input value (IST wall time) to an ISO string. */
export function istLocalInputToIso(value: string): string | null {
  if (!value) return null;
  const parsed = new Date(`${value}:00+05:30`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

/** Converts an ISO timestamp to a datetime-local value in Asia/Kolkata. */
export function isoToIstLocalInput(
  date: Date | string | null | undefined,
): string {
  if (!date) return "";
  const value = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(value.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(value);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}
