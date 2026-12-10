import { describe, expect, it } from "vitest";
import { bannerText, countdownLabel, daysUntil, isBannerVisible, normalizeBanner, DEFAULT_ORDER_BANNER } from "./order-banner";

// 2026-12-10 14:00 UTC = 10:00 in Trinidad
const NOW = new Date("2026-12-10T14:00:00Z");

describe("order banner", () => {
  it("counts days in Trinidad time", () => {
    expect(daysUntil("2026-12-18", NOW)).toBe(8);
    expect(daysUntil("2026-12-10", NOW)).toBe(0);
    // 02:00 UTC on the 11th is still the 10th in Trinidad
    expect(daysUntil("2026-12-10", new Date("2026-12-11T02:00:00Z"))).toBe(0);
  });
  it("fills in the date", () => {
    expect(bannerText({ enabled: true, close_date: "2026-12-19", message: "Orders close on {date}." })).toBe("Orders close on Saturday, December 19.");
    expect(bannerText({ enabled: true, close_date: "2026-12-18", message: "Last call" })).toBe("Last call (Friday, December 18)");
  });
  it("hides when off or past", () => {
    expect(isBannerVisible({ ...DEFAULT_ORDER_BANNER, close_date: "2026-12-18" }, NOW)).toBe(true);
    expect(isBannerVisible({ ...DEFAULT_ORDER_BANNER, close_date: "2026-12-09" }, NOW)).toBe(false);
    expect(isBannerVisible({ ...DEFAULT_ORDER_BANNER, enabled: false }, NOW)).toBe(false);
  });
  it("normalizes bad data", () => {
    expect(normalizeBanner(null)).toEqual(DEFAULT_ORDER_BANNER);
    expect(normalizeBanner({ enabled: false, close_date: "nope", message: "  " })).toEqual({ ...DEFAULT_ORDER_BANNER, enabled: false });
  });
  it("labels the countdown", () => {
    expect(countdownLabel(0)).toBe("Last day today");
    expect(countdownLabel(1)).toBe("1 day left");
    expect(countdownLabel(5)).toBe("5 days left");
  });
});
