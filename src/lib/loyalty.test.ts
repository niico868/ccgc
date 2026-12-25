import { expect, it } from "vitest";
import { countItems, pointsBalance, pointsFor, pointsValue } from "./loyalty";

it("counts full sets only", () => {
  expect(pointsFor(5, 0)).toBe(10);
  expect(pointsFor(7, 0)).toBe(10);
  expect(pointsFor(5, 6)).toBe(15.5);
});

it("counts only the items that earn points", () => {
  const items = [
    { category: "salad", quantity: 3 },
    { category: "meal", quantity: 2 },
    { category: "juice", quantity: 6 },
    { category: "treat", quantity: 4 },
  ];
  expect(countItems(items)).toEqual({ food: 5, drink: 6 });
  expect(countItems(null)).toEqual({ food: 0, drink: 0 });
});

it("shows what points are worth", () => {
  expect(pointsValue(775)).toBe("$775");
  expect(pointsValue(15.5)).toBe("$15.50");
  expect(pointsValue(1000)).toBe("$1,000");
});

it("leaves cancelled orders out of the balance and adds points given by hand", () => {
  const orders = [
    { status: "received", loyalty_points: 20 },
    { status: "cancelled", loyalty_points: 50 },
  ];
  expect(pointsBalance(orders, 10)).toBe(30);
});
