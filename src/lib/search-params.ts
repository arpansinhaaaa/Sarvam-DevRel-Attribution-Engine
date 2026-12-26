export type SearchParamValue = string | string[] | undefined;

/**
 * Returns the first value for a query parameter. Repeated parameters arrive as
 * arrays in Next.js pages; taking the first entry keeps parsing safe.
 */
export function firstSearchParam(value: SearchParamValue): string | null {
  if (Array.isArray(value)) {
    const first = value.find((entry) => typeof entry === "string");
    return first ?? null;
  }
  return typeof value === "string" ? value : null;
}

/** Returns the first value trimmed, or null when absent or blank. */
export function trimmedSearchParam(value: SearchParamValue): string | null {
  const first = firstSearchParam(value);
  if (first === null) return null;
  const trimmed = first.trim();
  return trimmed.length > 0 ? trimmed : null;
}
