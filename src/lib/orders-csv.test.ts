import { describe, expect, it } from "vitest";
import { ordersToCsv } from "./orders-csv";

const order = {
  id: "a", order_ref: "CCGC-5000", created_at: "2026-12-06T12:00:00Z", required_fulfillment_date: "2026-12-07",
  simple_status: "pending", customer_name: "Zara, \"Z\"", phone: "+18687771234", email: null,
  fulfillment: "Pickup", pickup_location: "Trincity (2 PM to 5 PM)", delivery_address: null, delivery_zone: null,
  fulfillment_window: null, payment_method: "Cash", payment_received: false, subtotal: 120, delivery_fee: 0,
  discount_code: null, discount_amount: 0, total: 120, allergy_info: "=nuts", notes: "line1\nline2",
  drop_off_instructions: null, admin_note: null,
};

describe("ordersToCsv", () => {
  it("writes a header and one row per order with item summary", () => {
    const csv = ordersToCsv([order], { a: [{ product_name: "Salad", quantity: 2, protein: "Chicken", size: null, excluded_ingredients: "onion", item_instructions: null }] });
    const lines = csv.split("\r\n");
    expect(lines[0].startsWith("Order #,Placed")).toBe(true);
    expect(csv).toContain('"Zara, ""Z"""');
    expect(csv).toContain("2x Salad (Chicken) [no onion]");
    expect(csv).toContain(",'=nuts,");
    expect(csv).toContain('"line1\nline2"');
  });
});
