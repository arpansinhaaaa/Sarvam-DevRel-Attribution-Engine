import { logger, type Logger } from "@/lib/logger";

export const REQUEST_ID_HEADER = "x-request-id";

const VALID_REQUEST_ID = /^[A-Za-z0-9._-]{1,128}$/;

export function createRequestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Returns a safe request id from the incoming headers, or creates one.
 * Incoming values are validated so a caller cannot inject arbitrary text
 * into logs or response headers.
 */
export function getRequestId(headers: Headers): string {
  const existing = headers.get(REQUEST_ID_HEADER)?.trim();
  if (existing && VALID_REQUEST_ID.test(existing)) {
    return existing;
  }
  return createRequestId();
}

/**
 * Returns a logger bound to the request id so every log line from a route
 * handler can be correlated with the response header.
 */
export function requestLogger(request: Request): Logger {
  return logger.child({ requestId: getRequestId(request.headers) });
}
