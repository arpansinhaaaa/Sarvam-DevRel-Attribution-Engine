export class DevRelError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "DevRelError";
    this.code = code;
  }
}

export class DevRelValidationError extends DevRelError {
  constructor(message: string) {
    super(message, "validation_error");
    this.name = "DevRelValidationError";
  }
}

export class DevRelHttpError extends DevRelError {
  readonly status: number;
  readonly body: unknown;
  readonly retryAfterMs: number | null;

  constructor(
    status: number,
    body: unknown,
    retryAfterMs: number | null = null,
    message?: string,
  ) {
    super(
      message ?? `DevRel webhook request failed with status ${status}.`,
      "http_error",
    );
    this.name = "DevRelHttpError";
    this.status = status;
    this.body = body;
    this.retryAfterMs = retryAfterMs;
  }
}

export class DevRelTimeoutError extends DevRelError {
  readonly timeoutMs: number;

  constructor(timeoutMs: number) {
    super(`DevRel webhook request timed out after ${timeoutMs}ms.`, "timeout");
    this.name = "DevRelTimeoutError";
    this.timeoutMs = timeoutMs;
  }
}

export class DevRelNetworkError extends DevRelError {
  constructor(message: string) {
    super(message, "network_error");
    this.name = "DevRelNetworkError";
  }
}
