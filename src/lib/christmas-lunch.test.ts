import { describe, expect, it } from "vitest";
import { validateOrderAvailability, unavailableMeals } from "./menu-rotation";
import { basketChristmasDate, christmasCutoffLabel, christmasDayOpen, isChristmasOrder } from "./christmas-lunch";
import { christmasProduction } from "./christmas-production";
import { saladDaysAhead } from "./fulfillment";

const NOW = new Date("2026-12-13T10:00:00-04:00"); // Sunday 13 Dec, Trinidad
const lunch18 = { itemId: "xmas-lunch-2026-12-18", category: "christmas" };
const oldEve = { itemId: "xmas-lunch-2026-12-24", category: "christmas" };
const salad = { itemId: "salad-chefs-choice", category: "salad" };

describe("Christmas lunch ordering", () => {
  it("the lunch sets its own date", () => {
    expect(basketChristmasDate([lunch18, salad]).date).toBe("2026-12-18");
    expect(() => validateOrderAvailability([lunch18], "2026-12-18", NOW)).not.toThrow();
    expect(() => validateOrderAvailability([oldEve], "2026-12-24", NOW)).toThrow(/no longer on the menu/);
  });

  it("refuses the wrong date", () => {
    expect(() => validateOrderAvailability([lunch18], "2026-12-21", NOW)).toThrow(/Friday 18 December/);
  });

  it("Friday 18 December takes only the Christmas Lunch", () => {
    expect(() => validateOrderAvailability([lunch18, salad], "2026-12-18", NOW)).toThrow(/Only the Christmas Lunch/);
    expect(() => validateOrderAvailability([salad], "2026-12-18", NOW)).toThrow();
    expect(unavailableMeals([lunch18, salad], "2026-12-18")).toEqual([salad]);
  });

  it("closes at 11:59 PM the day before", () => {
    expect(christmasDayOpen("2026-12-18", new Date("2026-12-17T23:59:00-04:00"))).toBe(true);
    expect(christmasDayOpen("2026-12-18", new Date("2026-12-18T00:00:00-04:00"))).toBe(false);
  });

  it("makes Christmas orders pickup only", () => {
    expect(isChristmasOrder([{ itemId: "xmas-lunch-2026-12-18", category: "christmas" }])).toBe(true);
    expect(isChristmasOrder([{ itemId: "x", category: "treat" }])).toBe(true);
    expect(isChristmasOrder([{ itemId: "x", category: "salad" }])).toBe(false);
  });
});

describe("Christmas production", () => {
  it("adds up proteins by day and combined, without cancelled orders", () => {
    const { days, combined } = christmasProduction([
      { id: "1", required_fulfillment_date: "2026-12-18", simple_status: "pending", items: [{ ...lunch18, protein: "Chicken + Turkey", quantity: 5 }, { ...salad, quantity: 2 }] },
      { id: "2", required_fulfillment_date: "2026-12-18", simple_status: "done", items: [{ ...lunch18, protein: "Fish + Ham", quantity: 2 }, { ...lunch18, protein: "Chicken + Turkey", quantity: 1 }] },
      { id: "3", required_fulfillment_date: "2026-12-18", simple_status: "cancelled", items: [{ ...lunch18, protein: "Fish", quantity: 9 }] },
    ]);
    expect(days).toHaveLength(1);
    expect(days[0]).toMatchObject({ total: 8, orders: 2 });
    expect(days[0].byProtein).toEqual({ Chicken: 6, Fish: 2, Ham: 2, Turkey: 6 });
    expect(combined).toMatchObject({ total: 8, orders: 2 });
  });
});

describe("salad and meal holiday break", () => {
  it("the date list skips 12 Dec to 2 Jan and starts again on Monday 4 January", () => {
    const days = saladDaysAhead(6, NOW).map((d) => d.value);
    expect(days[0]).toBe("2027-01-04");
    expect(days.some((d) => d > "2026-12-11" && d < "2027-01-03")).toBe(false);
  });
  it("refuses salads inside the break and accepts them from 4 January", () => {
    expect(() => validateOrderAvailability([salad], "2026-12-21", NOW)).toThrow();
    expect(() => validateOrderAvailability([salad], "2027-01-04", NOW)).not.toThrow();
  });
  it("before the break, 11 December was still open", () => {
    expect(saladDaysAhead(6, new Date("2026-12-10T10:00:00-04:00"))[0].value).toBe("2026-12-11");
  });
});

describe("christmasCutoffLabel", () => {
  it("says tonight on the last day to order, in Trinidad time", () => {
    expect(christmasCutoffLabel("2026-12-18", new Date("2026-12-17T17:00:00-04:00"))).toBe("tonight, 11:59 PM");
    expect(christmasCutoffLabel("2026-12-18", new Date("2026-12-17T23:59:00-04:00"))).toBe("tonight, 11:59 PM");
  });
  it("names the day before on earlier days", () => {
    expect(christmasCutoffLabel("2026-12-18", new Date("2026-12-16T12:00:00-04:00"))).toBe("11:59 PM Thursday 17 December");
  });
});
