import { describe, expect, it } from "vitest";
import { decorUp } from "./holiday-assets";
import { ALL_ITEMS, isRetiredChristmasSlug } from "./menu-data";
import { getSitemapEntries } from "../routes/sitemap[.]xml";

describe("Christmas decorations", () => {
  it("stay up through 6 January in Trinidad time, then come down", () => {
    expect(decorUp(new Date("2026-12-24T12:00:00-04:00"))).toBe(true);
    expect(decorUp(new Date("2027-01-06T23:30:00-04:00"))).toBe(true);
    expect(decorUp(new Date("2027-01-07T00:30:00-04:00"))).toBe(false);
  });
});

describe("retired Christmas menu", () => {
  it("is out of the menu and the sitemap", () => {
    expect(ALL_ITEMS.some((i) => i.category === "christmas" || i.category === "treat")).toBe(false);
    expect(getSitemapEntries().some((e) => /christmas|rum-cake|pastelle/i.test(e.path))).toBe(false);
  });

  it("knows its old item pages, so they can be sent home", () => {
    expect(isRetiredChristmasSlug("christmas-package")).toBe(true);
    expect(isRetiredChristmasSlug("chopped-salad")).toBe(false);
  });
});
