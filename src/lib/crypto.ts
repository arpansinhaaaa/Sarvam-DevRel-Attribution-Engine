import { createHash } from "node:crypto";

/**
 * Deterministic SHA-256 hash for one-time tokens such as ambassador
 * invites. Only the hash is stored; the plaintext token is shown once
 * and never logged.
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
