import { describe, expect, it } from "vitest";
import { validateOrderAvailability, unavailableMeals } from "./menu-rotation";
import { basketChristmasDate, christmasDayOpen } from "./christmas-lunch";
import { christmasProduction } from "./christmas-production";

const NOW = new Date("2026-12-13T10:00:00-04:00"); // Sunday 13 Dec, Trinidad
const lunch18 = { itemId: "xmas-lunch-2026-12-18", category: "christmas" };
const lunch24 = { itemId: "xmas-lunch-2026-12-24", category: "christmas" };
const salad = { itemId: "salad-chefs-choice", category: "salad" };

describe("Christmas lunch ordering", () => {
  it("the lunch sets its own date", () => {
    expect(basketChristmasDate([lunch18, salad]).date).toBe("2026-12-18");
    expect(() => validateOrderAvailability([lunch18], "2026-12-18", NOW)).not.toThrow();
    expect(() => validateOrderAvailability([lunch24], "2026-12-24", NOW)).not.toThrow();
  });

  it("refuses the wrong date", () => {
    expect(() => validateOrderAvailability([lunch18], "2026-12-21", NOW)).toThrow(/Friday 18 December/);
  });

  it("keeps the two lunch days as separate orders", () => {
    expect(() => validateOrderAvailability([lunch18, lunch24], "2026-12-18", NOW)).toThrow(/different days/);
  });

  it("24 December takes only the Christmas Eve Lunch", () => {
    expect(() => validateOrderAvailability([lunch24, salad], "2026-12-24", NOW)).toThrow(/Only the Christmas Eve Lunch/);
    expect(() => validateOrderAvailability([salad], "2026-12-24", NOW)).toThrow();
    expect(unavailableMeals([lunch24, salad], "2026-12-24")).toEqual([salad]);
  });

  it("regular items still go with the Friday 18 lunch", () => {
    expect(() => validateOrderAvailability([lunch18, salad], "2026-12-18", NOW)).not.toThrow();
  });

  it("closes at 8 AM on the day", () => {
    expect(christmasDayOpen("2026-12-18", new Date("2026-12-18T07:59:00-04:00"))).toBe(true);
    expect(christmasDayOpen("2026-12-18", new Date("2026-12-18T08:00:00-04:00"))).toBe(false);
  });
});

describe("Christmas production", () => {
  it("adds up proteins by day and combined, without cancelled orders", () => {
    const { days, combined } = christmasProduction([
      { id: "1", required_fulfillment_date: "2026-12-18", simple_status: "pending", items: [{ ...lunch18, protein: "Turkey", quantity: 5 }, { ...salad, quantity: 2 }] },
      { id: "2", required_fulfillment_date: "2026-12-24", simple_status: "done", items: [{ ...lunch24, protein: "Ham", quantity: 2 }, { ...lunch24, protein: "Turkey", quantity: 1 }] },
      { id: "3", required_fulfillment_date: "2026-12-24", simple_status: "cancelled", items: [{ ...lunch24, protein: "Fish", quantity: 9 }] },
    ]);
    expect(days[0]).toMatchObject({ total: 5, orders: 1 });
    expect(days[0].byProtein.Turkey).toBe(5);
    expect(days[1]).toMatchObject({ total: 3, orders: 1 });
    expect(days[1].byProtein).toMatchObject({ Ham: 2, Turkey: 1, Fish: 0 });
    expect(combined).toMatchObject({ total: 8, orders: 2 });
    expect(combined.byProtein.Turkey).toBe(6);
  });
});
