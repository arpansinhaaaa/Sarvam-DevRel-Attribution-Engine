import { describe, expect, it } from "vitest";
import {
  generateOpaqueToken,
  randomSlugSuffix,
  slugify,
} from "../../src/lib/slugs";

describe("slugify", () => {
  it("creates url-safe slugs from names", () => {
    expect(slugify("GDG Kolkata")).toBe("gdg-kolkata");
    expect(slugify("Friends of Figma")).toBe("friends-of-figma");
  });

  it("collapses separators and trims the ends", () => {
    expect(slugify("Build with Sarvam AI - Kolkata Workshop!")).toBe(
      "build-with-sarvam-ai-kolkata-workshop",
    );
    expect(slugify("--  Hello   World  --")).toBe("hello-world");
  });

  it("falls back to an empty string for symbol-only input", () => {
    expect(slugify("!!!")).toBe("");
  });
});

describe("randomSlugSuffix", () => {
  it("returns lowercase alphanumeric text of the requested length", () => {
    const suffix = randomSlugSuffix(6);
    expect(suffix).toHaveLength(6);
    expect(suffix).toMatch(/^[a-z0-9]{6}$/);
  });
});

describe("generateOpaqueToken", () => {
  it("returns hex of twice the requested bytes", () => {
    const token = generateOpaqueToken(24);
    expect(token).toHaveLength(48);
    expect(token).toMatch(/^[0-9a-f]{48}$/);
  });

  it("does not produce the same token twice in a row", () => {
    expect(generateOpaqueToken()).not.toBe(generateOpaqueToken());
  });
});
