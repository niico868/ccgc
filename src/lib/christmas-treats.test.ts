import { describe, expect, it } from "vitest";
import { addLine, lineLabel, orderMessage, orderTotal, setQty, splitCountdown, msUntilTT, treatDates, treatsOpen, TREATS } from "./christmas-treats";

describe("christmas treats", () => {
  it("has one rum cake card with both sizes, and the package first", () => {
    expect(TREATS[0].key).toBe("package");
    const cake = TREATS.find((t) => t.key === "rum-cake")!;
    expect(cake.sizes.map((s) => s.price)).toEqual([150, 220]);
  });

  it("merges the same product, size and choices", () => {
    let lines = addLine([], { key: "rum-cake", size: "rum-cake-12", choices: {}, qty: 1 });
    lines = addLine(lines, { key: "rum-cake", size: "rum-cake-12", choices: {}, qty: 2 });
    lines = addLine(lines, { key: "juice", size: "juice-2l", choices: { Flavour: "Sorrel" }, qty: 1 });
    expect(lines).toHaveLength(2);
    expect(orderTotal(lines)).toBe(3 * 220 + 40);
    expect(lineLabel(lines[0])).toBe('3 × Black Rum Cake 12"');
    expect(orderTotal(setQty(lines, 0, 0))).toBe(40);
  });

  it("writes a board message with the details", () => {
    const msg = orderMessage([{ key: "package", size: "package", choices: { Juice: "Sorrel", Sauce: "Chow chow" }, qty: 1 }], {
      name: "Ann", phone: "+18684884248", method: "Delivery", date: "2026-12-20", area: "Trincity", notes: "",
    });
    expect(msg).toContain("Christmas Package (juice: Sorrel, sauce: Chow chow): $350");
    expect(msg).toContain("Delivery on Sun 20 Dec to Trincity");
  });

  it("offers days up to the 23rd and closes after it (Trinidad time)", () => {
    const d = treatDates(new Date("2026-12-20T15:00:00Z"));
    expect(d[0]).toBe("2026-12-21");
    expect(d.at(-1)).toBe("2026-12-23");
    expect(treatsOpen(new Date("2026-12-24T03:59:00Z"))).toBe(true); // 11:59 PM on the 23rd in Trinidad
    expect(treatsOpen(new Date("2026-12-24T04:00:00Z"))).toBe(false);
  });

  it("counts down to 8 AM on the 18th", () => {
    const ms = msUntilTT("2026-12-18", 8, new Date("2026-12-17T11:00:00Z"));
    expect(splitCountdown(ms)).toEqual({ days: 1, hours: 1, minutes: 0, seconds: 0 });
  });
});
