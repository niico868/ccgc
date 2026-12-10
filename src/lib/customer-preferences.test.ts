import { describe, expect, it } from "vitest";
import { customerPreferences, type PrefItem, type PrefOrder } from "./customer-preferences";

const o = (p: Partial<PrefOrder> & { id: string }): PrefOrder => ({
  simple_status: "done",
  fulfillment: "Delivery",
  pickup_location: null,
  delivery_address: null,
  required_fulfillment_date: null,
  notes: null,
  allergy_info: null,
  drop_off_instructions: null,
  created_at: "2026-12-01T12:00:00Z",
  ...p,
});
const i = (p: Partial<PrefItem> & { order_id: string; product_name: string }): PrefItem => ({
  quantity: 1,
  protein: null,
  size: null,
  excluded_ingredients: null,
  item_instructions: null,
  ...p,
});

describe("customerPreferences", () => {
  const orders = [
    o({
      id: "a",
      allergy_info: "Peanuts",
      required_fulfillment_date: "2026-12-07",
      delivery_address: "1 Old St",
      created_at: "2026-11-01T12:00:00Z",
    }),
    o({
      id: "b",
      allergy_info: "peanuts",
      notes: "None",
      required_fulfillment_date: "2026-12-14",
      delivery_address: "2 New Rd",
      drop_off_instructions: "Leave at gate",
    }),
    o({ id: "c", simple_status: "cancelled", allergy_info: "Shellfish" }),
  ];
  const items = [
    i({
      order_id: "a",
      product_name: "Caesar Salad",
      quantity: 2,
      excluded_ingredients: "onions, Croutons",
      protein: "Chicken",
    }),
    i({
      order_id: "b",
      product_name: "Caesar Salad",
      excluded_ingredients: "Onions",
      item_instructions: "Dressing on the side",
      protein: "chicken",
    }),
    i({ order_id: "b", product_name: "Green Juice", quantity: 3 }),
    i({ order_id: "c", product_name: "Ignored", excluded_ingredients: "tomato" }),
  ];
  const p = customerPreferences(orders, items);

  it("groups repeated requests regardless of case and skips 'none'", () => {
    expect(p.allergies).toEqual([{ text: "Peanuts", count: 2 }]);
    expect(p.leavesOut).toEqual([
      { text: "onions", count: 2 },
      { text: "Croutons", count: 1 },
    ]);
    expect(p.orderNotes).toEqual([]);
    expect(p.proteins).toEqual([{ text: "Chicken", count: 2 }]);
  });
  it("ignores cancelled orders", () => {
    expect(p.leavesOut.map((x) => x.text)).not.toContain("tomato");
    expect(p.allergies.map((x) => x.text)).not.toContain("Shellfish");
  });
  it("finds favourites by quantity, usual day and latest address", () => {
    expect(p.favourites[0]).toEqual({ text: "Caesar Salad", count: 3 });
    expect(p.favourites[1]).toEqual({ text: "Green Juice", count: 3 });
    expect(p.usualDay).toBe("Monday");
    expect(p.usualFulfillment).toBe("Delivery");
    expect(p.lastAddress).toBe("2 New Rd");
    expect(p.dropOff).toEqual([{ text: "Leave at gate", count: 1 }]);
    expect(p.itemRequests).toEqual([{ text: "Dressing on the side", count: 1 }]);
  });
});
