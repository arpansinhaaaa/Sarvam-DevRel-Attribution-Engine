import { logger, redactLogValue, serializeError } from "@/lib/logger";
import { recordRecentError } from "@/lib/observability";
import { APP_VERSION } from "@/lib/version";

const SENTRY_TIMEOUT_MS = 3_000;
let warnedInvalidDsn = false;

export type SentryDsnParts = {
  dsn: string;
  publicKey: string;
  host: string;
  projectId: string;
  envelopeUrl: string;
};

export function parseSentryDsn(
  dsn: string | undefined,
): SentryDsnParts | null {
  if (!dsn) return null;
  try {
    const url = new URL(dsn);
    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\/+/, "").split("/")[0];
    if (!publicKey || !projectId) return null;
    return {
      dsn,
      publicKey,
      host: url.host,
      projectId,
      envelopeUrl: `${url.protocol}//${url.host}/api/${projectId}/envelope/`,
    };
  } catch {
    return null;
  }
}

export function isSentryConfigured(): boolean {
  return parseSentryDsn(process.env.SENTRY_DSN) !== null;
}

type StackFrame = {
  filename?: string;
  function?: string;
  lineno?: number;
  colno?: number;
  in_app?: boolean;
};

export function parseStackFrames(stack: string | undefined): StackFrame[] {
  if (!stack) return [];
  const frames: StackFrame[] = [];
  for (const line of stack.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("at ")) continue;
    const match = trimmed.match(/^at\s+(?:(.+?)\s+\()?(.+?):(\d+):(\d+)\)?$/);
    if (!match) continue;
    const [, fn, filename, lineNo, colNo] = match;
    frames.push({
      ...(fn ? { function: fn } : {}),
      filename,
      lineno: Number.parseInt(lineNo, 10),
      colno: Number.parseInt(colNo, 10),
      in_app: !filename.includes("node_modules"),
    });
  }
  return frames.reverse();
}

function createEventId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`
    .padEnd(32, "0")
    .slice(0, 32);
}

export function buildSentryEnvelope(input: {
  dsn: SentryDsnParts;
  error: unknown;
  context: Record<string, unknown>;
  level?: "error" | "warning" | "info";
}): string {
  const serialized = serializeError(input.error);
  const message =
    typeof serialized.message === "string"
      ? serialized.message
      : "Unknown error";
  const name =
    typeof serialized.name === "string" ? serialized.name : "Error";
  const stack =
    typeof serialized.stack === "string" ? serialized.stack : undefined;
  const id = createEventId();
  const platform =
    input.context.platform === "browser" ? "javascript" : "node";
  const context = redactLogValue(input.context) as Record<string, unknown>;
  const extra = { ...context };
  delete extra.platform;
  const event = {
    event_id: id,
    timestamp: Math.floor(Date.now() / 1000),
    platform,
    level: input.level ?? "error",
    logger: "buildtrail",
    environment: process.env.NODE_ENV ?? "development",
    release: APP_VERSION,
    message: { formatted: message },
    exception: {
      values: [
        {
          type: name,
          value: message,
          ...(stack
            ? { stacktrace: { frames: parseStackFrames(stack) } }
            : {}),
        },
      ],
    },
    tags: {
      ...(typeof extra.requestId === "string"
        ? { request_id: extra.requestId }
        : {}),
      ...(typeof extra.source === "string" ? { source: extra.source } : {}),
    },
    extra,
  };
  const envelopeHeader = {
    event_id: id,
    dsn: input.dsn.dsn,
    sent_at: new Date().toISOString(),
  };
  return [
    JSON.stringify(envelopeHeader),
    JSON.stringify({ type: "event" }),
    JSON.stringify(event),
  ].join("\n");
}

async function sendToSentry(
  dsn: SentryDsnParts,
  envelope: string,
): Promise<void> {
  try {
    const response = await fetch(dsn.envelopeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-sentry-envelope",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${dsn.publicKey}, sentry_client=buildtrail/${APP_VERSION}`,
      },
      body: envelope,
      signal: AbortSignal.timeout(SENTRY_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.warn(`Sentry ingest returned ${response.status}`);
    }
  } catch (error) {
    console.warn(
      "Failed to send error to Sentry",
      error instanceof Error ? error.message : error,
    );
  }
}

/**
 * Logs an error as structured JSON and forwards it to Sentry when
 * SENTRY_DSN is configured. Never throws, so callers can use it inside
 * catch blocks without changing control flow.
 */
export function captureException(
  error: unknown,
  context: Record<string, unknown> = {},
): void {
  const serialized = serializeError(error);
  const message =
    typeof serialized.message === "string"
      ? serialized.message
      : "Unhandled error";
  logger.error(message, { ...context, error: serialized });
  recordRecentError({
    message,
    route: typeof context.route === "string" ? context.route : undefined,
    requestId:
      typeof context.requestId === "string" ? context.requestId : undefined,
  });
  const dsn = parseSentryDsn(process.env.SENTRY_DSN);
  if (!dsn) {
    if (process.env.SENTRY_DSN && !warnedInvalidDsn) {
      warnedInvalidDsn = true;
      logger.warn("SENTRY_DSN is set but invalid; error tracking is disabled.");
    }
    return;
  }
  const envelope = buildSentryEnvelope({ dsn, error, context });
  void sendToSentry(dsn, envelope);
}

export function captureMessage(
  message: string,
  level: "info" | "warning" | "error" = "info",
  context: Record<string, unknown> = {},
): void {
  if (level === "error") {
    logger.error(message, context);
    recordRecentError({
      message,
      route: typeof context.route === "string" ? context.route : undefined,
      requestId:
        typeof context.requestId === "string" ? context.requestId : undefined,
    });
  } else if (level === "warning") {
    logger.warn(message, context);
  } else {
    logger.info(message, context);
  }
  const dsn = parseSentryDsn(process.env.SENTRY_DSN);
  if (!dsn) return;
  const envelope = buildSentryEnvelope({
    dsn,
    error: { name: "Message", message },
    context,
    level,
  });
  void sendToSentry(dsn, envelope);
}
