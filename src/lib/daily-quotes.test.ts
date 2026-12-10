import { describe, expect, it } from "vitest";
import { DAILY_QUOTES, SLOW_DAY_TIPS, isSlowPeriod, quoteForDate, slowDayTipForDate, trinidadDateISO } from "./daily-quotes";

describe("daily quotes", () => {
  it("starts the rotation with the favourite on 2026-12-08", () => {
    expect(quoteForDate("2026-12-08").text).toContain("Clean, green and unstoppable");
  });
  it("shows every quote once before repeating", () => {
    const seen = new Set<string>();
    for (let i = 0; i < DAILY_QUOTES.length; i++) {
      seen.add(quoteForDate(new Date(Date.UTC(2026, 11, 8 + i)).toISOString().slice(0, 10)).text);
    }
    expect(seen.size).toBe(DAILY_QUOTES.length);
    expect(quoteForDate("2027-01-02")).toEqual(quoteForDate("2026-12-08"));
  });
  it("works for dates before the start", () => {
    expect(quoteForDate("2026-12-07")).toEqual(DAILY_QUOTES[DAILY_QUOTES.length - 1]);
    expect(SLOW_DAY_TIPS).toContain(slowDayTipForDate("2020-01-01"));
  });
  it("keeps the same quote all day in Trinidad and turns over at local midnight", () => {
    expect(trinidadDateISO(new Date("2026-12-09T03:59:00Z"))).toBe("2026-12-08");
    expect(trinidadDateISO(new Date("2026-12-09T04:00:00Z"))).toBe("2026-12-09");
  });
});

describe("slow order periods", () => {
  it("is not slow without history", () => {
    expect(isSlowPeriod({ last2Days: 0, last7Days: 0, previous28Days: 0 })).toBe(false);
  });
  it("is slow when the week is under 70% of usual", () => {
    expect(isSlowPeriod({ last2Days: 1, last7Days: 6, previous28Days: 40 })).toBe(true);
    expect(isSlowPeriod({ last2Days: 1, last7Days: 7, previous28Days: 40 })).toBe(false);
  });
  it("is slow after two days with no orders", () => {
    expect(isSlowPeriod({ last2Days: 0, last7Days: 20, previous28Days: 40 })).toBe(true);
  });
});
