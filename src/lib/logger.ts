/**
 * Structured JSON logger that works in both Node and the browser.
 *
 * Every record is a single line of JSON with a timestamp, level, message and
 * service name. Sensitive keys are redacted and long strings are truncated so
 * logs stay safe to ship to a log drain.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogContext = Record<string, unknown>;

const SENSITIVE_KEY_PATTERN =
  /authorization|cookie|password|secret|token|api[-_]?key|private[-_]?key|dsn/i;
const MAX_STRING_LENGTH = 2_000;
const MAX_DEPTH = 5;
const MAX_ARRAY_ITEMS = 50;

function runtimeEnv(): Record<string, string | undefined> {
  return typeof process !== "undefined"
    ? (process.env as Record<string, string | undefined>)
    : {};
}

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY_PATTERN.test(key);
}

export function serializeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    const extra = error as Error & { digest?: unknown; code?: unknown };
    return {
      name: error.name,
      message: error.message,
      ...(error.stack ? { stack: error.stack } : {}),
      ...(typeof extra.digest === "string" ? { digest: extra.digest } : {}),
      ...(typeof extra.code === "string" ? { code: extra.code } : {}),
    };
  }
  if (typeof error === "object" && error !== null) {
    return redactLogValue(error) as Record<string, unknown>;
  }
  return { message: String(error) };
}

export function redactLogValue(
  value: unknown,
  depth = 0,
  seen = new WeakSet<object>(),
): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.length > MAX_STRING_LENGTH
      ? `${value.slice(0, MAX_STRING_LENGTH)}...`
      : value;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();
  if (value instanceof Error) return serializeError(value);
  if (typeof value !== "object") return String(value);
  if (depth >= MAX_DEPTH) return "[truncated]";
  if (seen.has(value)) return "[circular]";
  seen.add(value);
  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((item) => redactLogValue(item, depth + 1, seen));
  }
  const result: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    result[key] = isSensitiveKey(key)
      ? "[redacted]"
      : redactLogValue(entry, depth + 1, seen);
  }
  return result;
}

function safeStringify(record: Record<string, unknown>): string {
  try {
    return JSON.stringify(record);
  } catch {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "error",
      message: "Failed to serialize log record",
      service: "buildtrail",
    });
  }
}

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function levelEnabled(level: LogLevel): boolean {
  const env = runtimeEnv();
  const configured = env.LOG_LEVEL?.toLowerCase();
  if (configured && configured in LEVEL_ORDER) {
    return LEVEL_ORDER[level] >= LEVEL_ORDER[configured as LogLevel];
  }
  if (level === "debug") {
    return env.NODE_ENV !== "production";
  }
  return true;
}

function write(
  level: LogLevel,
  message: string,
  context: LogContext,
  base: LogContext,
): void {
  if (!levelEnabled(level)) return;
  const record: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    message,
    service: "buildtrail",
    ...(redactLogValue(base) as Record<string, unknown>),
    ...(redactLogValue(context) as Record<string, unknown>),
  };
  const line = safeStringify(record);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export type Logger = {
  debug: (message: string, context?: LogContext) => void;
  info: (message: string, context?: LogContext) => void;
  warn: (message: string, context?: LogContext) => void;
  error: (message: string, context?: LogContext) => void;
  child: (context: LogContext) => Logger;
};

function createLogger(base: LogContext = {}): Logger {
  return {
    debug: (message, context = {}) => write("debug", message, context, base),
    info: (message, context = {}) => write("info", message, context, base),
    warn: (message, context = {}) => write("warn", message, context, base),
    error: (message, context = {}) => write("error", message, context, base),
    child: (context) => createLogger({ ...base, ...context }),
  };
}

export const logger: Logger = createLogger();
