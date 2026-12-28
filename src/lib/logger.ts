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
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE_CANDIDATE = /\+?\d[\d \t().-]{7,}\d/g;
const DATE_LIKE = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/;
const UUID_LIKE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_STRING_LENGTH = 2_000;
const MAX_DEPTH = 5;
const MAX_ARRAY_ITEMS = 50;

/**
 * Replaces email addresses and phone-like digit runs in free text so logs do
 * not carry personal data. Dates, UUIDs and ISO timestamps are left intact.
 */
export function redactPii(text: string): string {
  let result = text.replace(EMAIL_PATTERN, "[redacted-email]");
  result = result.replace(
    PHONE_CANDIDATE,
    (match: string, offset: number, full: string) => {
      const trimmed = match.trim();
      if (DATE_LIKE.test(trimmed) || UUID_LIKE.test(trimmed)) return match;
      const digits = match.replace(/\D/g, "");
      const hasSeparator = /[ \t().+-]/.test(match);
      if (digits.length < 10 || digits.length > (hasSeparator ? 15 : 12)) {
        return match;
      }
      const before = full[offset - 1] ?? "";
      const after = full[offset + match.length] ?? "";
      if (/[0-9a-fA-F-]/.test(before) || /[0-9a-fA-F:T]/.test(after)) {
        return match;
      }
      return "[redacted-phone]";
    },
  );
  return result;
}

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
      message: redactPii(error.message),
      ...(error.stack ? { stack: redactPii(error.stack) } : {}),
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
    const redacted = redactPii(value);
    return redacted.length > MAX_STRING_LENGTH
      ? `${redacted.slice(0, MAX_STRING_LENGTH)}...`
      : redacted;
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
    message: redactPii(message),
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
