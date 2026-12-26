import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signs a webhook body exactly like the platform expects:
 * `sha256=<HMAC-SHA256(secret, `${timestamp}.${rawBody}`)>`.
 */
export function signWebhookPayload(
  secret: string,
  timestamp: string,
  rawBody: string,
): string {
  const digest = createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return `sha256=${digest}`;
}

/** Verifies a webhook signature with a constant-time comparison. */
export function verifyWebhookSignature(input: {
  secret: string;
  timestamp: string;
  rawBody: string;
  signature: string;
}): boolean {
  const expected = signWebhookPayload(
    input.secret,
    input.timestamp,
    input.rawBody,
  );
  const provided = input.signature.startsWith("sha256=")
    ? input.signature
    : `sha256=${input.signature}`;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
