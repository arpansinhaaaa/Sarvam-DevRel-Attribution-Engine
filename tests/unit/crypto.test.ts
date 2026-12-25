import { describe, expect, it } from "vitest";
import {
  decryptSecret,
  encryptSecret,
  hashToken,
  timingSafeEqualHex,
} from "../../src/lib/crypto";

describe("hashToken", () => {
  it("returns a 64 character hex hash", () => {
    expect(hashToken("invite-token-example")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is deterministic for the same input", () => {
    expect(hashToken("token")).toBe(hashToken("token"));
  });

  it("differs for different inputs", () => {
    expect(hashToken("token-a")).not.toBe(hashToken("token-b"));
  });
});

describe("secret encryption", () => {
  it("round-trips a secret and produces a different ciphertext each time", () => {
    const secret = "integration-secret-value";
    const first = encryptSecret(secret);
    const second = encryptSecret(secret);
    expect(first).not.toBe(second);
    expect(decryptSecret(first)).toBe(secret);
    expect(decryptSecret(second)).toBe(secret);
  });

  it("rejects a tampered payload", () => {
    const encrypted = encryptSecret("integration-secret-value");
    const [iv, tag, ciphertext] = encrypted.split(".");
    const tampered = `${iv}.${tag}.${ciphertext.slice(0, -2)}AA`;
    expect(() => decryptSecret(tampered)).toThrow();
  });
});

describe("timingSafeEqualHex", () => {
  it("compares equal hex digests and rejects mismatches", () => {
    expect(timingSafeEqualHex("abcd", "abcd")).toBe(true);
    expect(timingSafeEqualHex("abcd", "abce")).toBe(false);
    expect(timingSafeEqualHex("abcd", "abc")).toBe(false);
    expect(timingSafeEqualHex("zzzz", "zzzz")).toBe(false);
  });
});
