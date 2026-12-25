import { describe, expect, it } from "vitest";
import { hashToken } from "../../src/lib/crypto";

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
