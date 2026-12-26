export type IntegrationHealthStatus =
  | "revoked"
  | "inactive"
  | "waiting"
  | "healthy"
  | "errors";

export type IntegrationHealthInput = {
  status: string;
  lastEventAt: Date | null;
  failureCount: number;
  lastErrorAt: Date | null;
};

/**
 * Derives a simple delivery health state from stored integration fields.
 * A recent error after the last successful event marks the integration as
 * having delivery errors; no successful event yet means it is waiting for
 * its first event.
 */
export function deriveIntegrationHealth(
  input: IntegrationHealthInput,
): IntegrationHealthStatus {
  if (input.status === "revoked") return "revoked";
  if (input.status !== "active") return "inactive";
  if (
    input.failureCount > 0 &&
    input.lastErrorAt &&
    (!input.lastEventAt || input.lastErrorAt > input.lastEventAt)
  ) {
    return "errors";
  }
  if (!input.lastEventAt) return "waiting";
  return "healthy";
}

export function integrationHealthLabel(
  status: IntegrationHealthStatus,
): string {
  switch (status) {
    case "revoked":
      return "Revoked";
    case "inactive":
      return "Inactive";
    case "waiting":
      return "Waiting for first event";
    case "errors":
      return "Recent delivery errors";
    case "healthy":
      return "Healthy";
  }
}

export function integrationHealthTone(
  status: IntegrationHealthStatus,
): "neutral" | "green" | "amber" | "red" {
  switch (status) {
    case "healthy":
      return "green";
    case "waiting":
      return "amber";
    case "errors":
      return "red";
    default:
      return "neutral";
  }
}
