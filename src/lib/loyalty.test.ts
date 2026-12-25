import { expect, it } from "vitest";
import { pointsBalance, pointsFor, pointsValue } from "./loyalty";

it("counts full sets only", () => {
  expect(pointsFor(5, 0)).toBe(10);
  expect(pointsFor(7, 0)).toBe(10);
  expect(pointsFor(5, 6)).toBe(15.5);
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
