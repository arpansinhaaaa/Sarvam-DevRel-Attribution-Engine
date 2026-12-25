import { describe, expect, it } from "vitest";
import { resolveDateRange, toQueryString } from "../../src/lib/date-range";

const now = new Date("2026-12-25T10:00:00.000Z"); // 15:30 IST

describe("resolveDateRange", () => {
  it("resolves last 30 and last 90 day presets", () => {
    const last30 = resolveDateRange({ preset: "last_30", now });
    expect(last30.from?.toISOString()).toBe("2026-11-25T10:00:00.000Z");
    expect(last30.to?.toISOString()).toBe(now.toISOString());
    expect(last30.label).toBe("Last 30 days");

    const last90 = resolveDateRange({ preset: "last_90", now });
    expect(last90.from?.toISOString()).toBe("2026-09-26T10:00:00.000Z");
  });

  it("resolves IST month boundaries", () => {
    const thisMonth = resolveDateRange({ preset: "this_month", now });
    expect(thisMonth.from?.toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(thisMonth.to?.toISOString()).toBe(now.toISOString());

    const lastMonth = resolveDateRange({ preset: "last_month", now });
    expect(lastMonth.from?.toISOString()).toBe("2026-10-31T18:30:00.000Z");
    expect(lastMonth.to?.toISOString()).toBe("2026-11-30T18:29:59.999Z");
  });

  it("resolves quarter and year boundaries in IST", () => {
    const quarter = resolveDateRange({ preset: "this_quarter", now });
    expect(quarter.from?.toISOString()).toBe("2026-09-30T18:30:00.000Z");

    const year = resolveDateRange({ preset: "this_year", now });
    expect(year.from?.toISOString()).toBe("2025-12-31T18:30:00.000Z");
  });

  it("supports all-time and custom ranges", () => {
    const all = resolveDateRange({ preset: "all", now });
    expect(all.from).toBeNull();
    expect(all.to).toBeNull();

    const custom = resolveDateRange({
      preset: "custom",
      from: "2026-12-01",
      to: "2026-12-10",
      now,
    });
    expect(custom.from?.toISOString()).toBe("2026-11-30T18:30:00.000Z");
    expect(custom.to?.toISOString()).toBe("2026-12-10T18:29:59.999Z");
  });

  it("falls back to the default preset for invalid input", () => {
    const fallback = resolveDateRange({
      preset: "custom",
      from: "not-a-date",
      to: "2026-12-10",
      now,
    });
    expect(fallback.label).toBe("Last 90 days");
    expect(fallback.from?.toISOString()).toBe("2026-09-26T10:00:00.000Z");
  });
});

describe("toQueryString", () => {
  it("omits empty values and encodes the rest", () => {
    expect(
      toQueryString({
        preset: "last_90",
        stateId: "",
        cityId: null,
        q: "a b",
      }),
    ).toBe("?preset=last_90&q=a+b");
    expect(toQueryString({})).toBe("");
  });
});
