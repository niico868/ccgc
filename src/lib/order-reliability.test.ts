import { describe, expect, it, vi } from "vitest";
import { deliveryMinimumsMet, isNewOrder, isOverduePending, withOrderTimeout, SUBMIT_TIMEOUT_MS } from "./order-reliability";

describe("delivery-only minimums", () => {
  it("accepts one food item for pickup", () => { expect(deliveryMinimumsMet("Pickup", 1, 0)).toBe(true); });
  it("accepts one drink for pickup", () => { expect(deliveryMinimumsMet("Pickup", 0, 1)).toBe(true); });
  it("requires five food items for delivery", () => {
    expect(deliveryMinimumsMet("Delivery", 4, 0)).toBe(false);
    expect(deliveryMinimumsMet("Delivery", 5, 0)).toBe(true);
  });
  it("requires six drinks for delivery", () => {
    expect(deliveryMinimumsMet("Delivery", 0, 5)).toBe(false);
    expect(deliveryMinimumsMet("Delivery", 0, 6)).toBe(true);
  });
  it("rejects an empty pickup basket", () => { expect(deliveryMinimumsMet("Pickup", 0, 0)).toBe(false); });
});

describe("admin order visibility", () => {
  it("identifies pending past dates as overdue without hiding them", () => {
    expect(isOverduePending({ simple_status: "pending", required_fulfillment_date: "2026-12-04" }, "2026-12-06")).toBe(true);
    expect(isOverduePending({ simple_status: "pending", required_fulfillment_date: "2026-12-07" }, "2026-12-06")).toBe(false);
    expect(isOverduePending({ simple_status: "done", required_fulfillment_date: "2026-12-04" }, "2026-12-06")).toBe(false);
  });
  it("marks only orders created in the last 24 hours as new", () => {
    const now = Date.parse("2026-12-06T12:00:00Z");
    expect(isNewOrder("2026-12-05T12:00:01Z", now)).toBe(true);
    expect(isNewOrder("2026-12-05T12:00:00Z", now)).toBe(false);
  });
});

describe("submission timeout", () => {
  it("fails after exactly 25 seconds so a retry can use the same key", async () => {
    vi.useFakeTimers();
    try {
      const outcome = withOrderTimeout(new Promise<never>(() => {}));
      const assertion = expect(outcome).rejects.toThrow("25 seconds");
      await vi.advanceTimersByTimeAsync(SUBMIT_TIMEOUT_MS);
      await assertion;
    } finally { vi.useRealTimers(); }
  });
  it("returns a successful submission without waiting for the timeout", async () => {
    expect(await withOrderTimeout(Promise.resolve({ orderRef: "CCGC-123" }))).toEqual({ orderRef: "CCGC-123" });
  });
});