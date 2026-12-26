export type ClientErrorSource =
  | "error-boundary"
  | "global-error"
  | "window"
  | "unhandled-rejection";

/**
 * Reports a browser error to the same-origin `/api/errors` endpoint. The
 * server route logs it and forwards it to Sentry when configured, so the
 * browser never needs the Sentry DSN or a cross-origin connection.
 */
export function reportClientError(
  error: unknown,
  source: ClientErrorSource = "error-boundary",
): void {
  if (typeof window === "undefined") return;
  const payload = {
    message: error instanceof Error ? error.message : String(error),
    name: error instanceof Error ? error.name : "Error",
    stack: error instanceof Error ? error.stack : undefined,
    digest:
      typeof (error as { digest?: unknown } | null)?.digest === "string"
        ? (error as { digest: string }).digest
        : undefined,
    path: window.location.pathname,
    source,
  };
  try {
    void fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Error reporting must never throw.
  }
}
