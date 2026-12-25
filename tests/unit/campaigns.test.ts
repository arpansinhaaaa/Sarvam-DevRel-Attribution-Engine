import { describe, expect, it } from "vitest";
import {
  buildRegistrationDestination,
  buildTrackingUrl,
  campaignTypeLabel,
  isSafeRedirectPath,
} from "../../src/lib/campaigns";

describe("tracking links", () => {
  it("builds a tracking URL from the app URL and slug", () => {
    expect(buildTrackingUrl("http://localhost:3000/", "gdg-kolkata-abc123")).toBe(
      "http://localhost:3000/r/gdg-kolkata-abc123",
    );
  });

  it("builds a relative registration destination", () => {
    expect(
      buildRegistrationDestination({
        campaignId: "campaign-1",
        sourceSlug: "linkedin-abc",
      }),
    ).toBe("/register?campaign=campaign-1&source=linkedin-abc");
  });

  it("labels known and custom campaign types", () => {
    expect(campaignTypeLabel("campus_tour")).toBe("Campus tour");
    expect(campaignTypeLabel("custom_programme")).toBe("custom programme");
  });
});

describe("redirect allow-list", () => {
  it("allows relative paths on this site", () => {
    expect(isSafeRedirectPath("/register")).toBe(true);
    expect(isSafeRedirectPath("/register?campaign=1&source=abc")).toBe(true);
  });

  it("blocks external URLs, protocol-relative paths and control characters", () => {
    expect(isSafeRedirectPath("https://evil.example")).toBe(false);
    expect(isSafeRedirectPath("//evil.example")).toBe(false);
    expect(isSafeRedirectPath("/\\evil.example")).toBe(false);
    expect(isSafeRedirectPath("/register\nSet-Cookie: x")).toBe(false);
    expect(isSafeRedirectPath("register")).toBe(false);
  });
});
