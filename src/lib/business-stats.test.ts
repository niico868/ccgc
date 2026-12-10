import { describe, expect, it } from "vitest";
import {
  buildCustomers,
  computeSalesStats,
  customersToCsv,
  personalize,
  weekStart,
  type StatsOrder,
} from "./business-stats";

const now = new Date("2026-12-08T16:00:00Z"); // Tue 12 noon in Trinidad

function order(p: Partial<StatsOrder> & { id: string; created_at: string }): StatsOrder {
  return {
    customer_name: "Ann Smith",
    phone: "4884248",
    email: null,
    total: 100,
    simple_status: "done",
    payment_received: true,
    required_fulfillment_date: null,
    ...p,
  };
}

describe("computeSalesStats", () => {
  const orders = [
    order({
      id: "a",
      created_at: "2026-12-08T13:00:00Z",
      total: 150,
      simple_status: "pending",
      payment_received: false,
      required_fulfillment_date: "2026-12-09",
    }),
    order({
      id: "b",
      created_at: "2026-12-03T13:00:00Z",
      total: "50.5",
      required_fulfillment_date: "2026-12-07",
    }),
    order({ id: "c", created_at: "2026-10-01T13:00:00Z", total: 80 }),
    order({ id: "x", created_at: "2026-12-08T14:00:00Z", total: 999, simple_status: "cancelled" }),
  ];
  const items = [
    { order_id: "a", product_name: "Green Juice", quantity: 2, line_total: 60 },
    { order_id: "b", product_name: "Green Juice", quantity: 1, line_total: 30 },
    { order_id: "b", product_name: "Caesar Salad", quantity: 1, line_total: 20.5 },
    { order_id: "x", product_name: "Ignored", quantity: 9, line_total: 9 },
  ];
  const s = computeSalesStats(orders, items, now);

  it("leaves cancelled orders out of sales", () => {
    expect(s.today).toEqual({ orders: 1, revenue: 150 });
    expect(s.last7).toEqual({ orders: 2, revenue: 200.5 });
    expect(s.allTime).toEqual({ orders: 3, revenue: 280.5 });
    expect(s.cancelledLast30).toBe(1);
  });
  it("tracks unpaid and pending", () => {
    expect(s.pendingOrders).toBe(1);
    expect(s.unpaidAmount).toBe(150);
  });
  it("ranks top items over 30 days", () => {
    expect(s.topItems[0]).toEqual({ name: "Green Juice", quantity: 3, revenue: 90 });
    expect(s.topItems.map((i) => i.name)).not.toContain("Ignored");
  });
  it("buckets weeks from Monday", () => {
    expect(weekStart("2026-12-08")).toBe("2026-12-07");
    expect(weekStart("2026-12-06")).toBe("2026-11-30");
    expect(s.weekly).toHaveLength(8);
    expect(s.weekly.at(-1)).toEqual({ weekStart: "2026-12-07", revenue: 150, orders: 1 });
    expect(s.weekly.at(-2)).toEqual({ weekStart: "2026-11-30", revenue: 50.5, orders: 1 });
  });
  it("counts fulfillment days", () => {
    expect(s.byFulfillmentDay).toEqual([
      { day: "Monday", orders: 1 },
      { day: "Wednesday", orders: 1 },
    ]);
  });
});

describe("buildCustomers", () => {
  it("merges orders by WhatsApp number in any format and sets groups", () => {
    const list = buildCustomers(
      [
        order({ id: "1", created_at: "2026-09-01T12:00:00Z", phone: "868-488-4248", total: 40 }),
        order({
          id: "2",
          created_at: "2026-09-10T12:00:00Z",
          phone: "+1 868 488 4248",
          email: "ann@x.com",
          total: 60,
        }),
        order({ id: "3", created_at: "2026-10-01T12:00:00Z", phone: "4884248", total: 50 }),
        order({
          id: "4",
          created_at: "2026-12-07T12:00:00Z",
          phone: "7771234",
          customer_name: "Bob",
          total: 30,
        }),
      ],
      [],
      now,
    );
    expect(list).toHaveLength(2);
    const ann = list.find((c) => c.name === "Ann Smith")!;
    expect(ann).toMatchObject({ phone: "+18684884248", email: "ann@x.com", orders: 3, spent: 150 });
    expect(ann.segments).toEqual(["all", "regular", "lapsed", "has_email"]);
    const bob = list.find((c) => c.name === "Bob")!;
    expect(bob.segments).toEqual(["all", "new"]);
    expect(list[0]!.name).toBe("Bob"); // most recent first
  });

  it("merges by email when the number changed", () => {
    const list = buildCustomers(
      [
        order({
          id: "1",
          created_at: "2026-11-01T12:00:00Z",
          phone: "4884248",
          email: "Ann@X.com",
        }),
        order({
          id: "2",
          created_at: "2026-12-01T12:00:00Z",
          phone: "7771234",
          email: "ann@x.com",
        }),
      ],
      [],
      now,
    );
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ orders: 2, phone: "+18687771234" });
  });

  it("flags recent unfinished checkouts only when no later order exists", () => {
    const list = buildCustomers(
      [order({ id: "1", created_at: "2026-12-05T12:00:00Z", phone: "4884248" })],
      [
        {
          stage: "failed",
          customer_name: "Ann",
          phone: "4884248",
          email: null,
          total: 90,
          updated_at: "2026-12-04T12:00:00Z",
        },
        {
          stage: "details_entered",
          customer_name: "Cara",
          phone: "6201234",
          email: null,
          total: 75,
          updated_at: "2026-12-06T12:00:00Z",
        },
        {
          stage: "details_entered",
          customer_name: "Old",
          phone: "6209999",
          email: null,
          total: 75,
          updated_at: "2026-10-01T12:00:00Z",
        },
        {
          stage: "submitted",
          customer_name: "Done",
          phone: "6208888",
          email: null,
          total: 75,
          updated_at: "2026-12-06T12:00:00Z",
        },
      ],
      now,
    );
    expect(list.find((c) => c.phone === "+18684884248")!.unfinishedAt).toBeNull();
    const cara = list.find((c) => c.name === "Cara")!;
    expect(cara.segments).toContain("unfinished");
    expect(cara.unfinishedTotal).toBe(75);
    expect(list.find((c) => c.name === "Old")!.segments).not.toContain("unfinished");
    expect(list.find((c) => c.name === "Done")).toBeUndefined();
  });

  it("does not count cancelled orders", () => {
    const [c] = buildCustomers(
      [order({ id: "1", created_at: "2026-12-01T12:00:00Z", simple_status: "cancelled" })],
      [],
      now,
    );
    expect(c).toMatchObject({ orders: 0, spent: 0, lastOrder: null });
  });
});

describe("messages and CSV", () => {
  it("fills first names, with a friendly fallback", () => {
    expect(personalize("Hi {first_name}!", { name: "Ann Smith" })).toBe("Hi Ann!");
    expect(personalize("Hi {first_name}!", { name: "Customer" })).toBe("Hi there!");
  });
  it("escapes CSV and blocks formula injection", () => {
    const [c] = buildCustomers(
      [order({ id: "1", created_at: "2026-12-01T12:00:00Z", customer_name: "=HACK, Inc" })],
      [],
      now,
    );
    expect(customersToCsv([c!]).split("\r\n")[1]).toMatch(/^"'=HACK, Inc",\+18684884248,/);
  });
});

describe("extra contacts", () => {
  it("merges accounts, old-site customers and people added by hand", () => {
    const list = buildCustomers(
      [
        order({
          id: "1",
          created_at: "2026-12-05T12:00:00Z",
          phone: "4884248",
          email: "ann@x.com",
          total: 100,
        }),
      ],
      [],
      now,
      [
        {
          source: "old_site",
          name: "Ann S",
          phone: "+1 868 488 4248",
          email: null,
          at: "2026-08-01T12:00:00Z",
          pastOrders: 4,
          pastSpent: 400,
          firstOrderAt: "2026-07-01T12:00:00Z",
          lastOrderAt: "2026-08-01T12:00:00Z",
        },
        {
          source: "account",
          name: "Ann Smith",
          phone: null,
          email: "ANN@x.com",
          at: "2026-11-01T12:00:00Z",
          optIn: true,
        },
        {
          source: "old_site",
          name: "Gone Gary",
          phone: "7771234",
          email: "gary@x.com",
          at: "2026-09-01T12:00:00Z",
          pastOrders: 2,
          pastSpent: 150,
          firstOrderAt: "2026-08-01T12:00:00Z",
          lastOrderAt: "2026-09-01T12:00:00Z",
        },
        {
          source: "manual",
          id: "m1",
          name: "Walk-in Wendy",
          phone: "6205555",
          email: null,
          at: "2026-12-09T12:00:00Z",
          note: "Likes the beet juice",
        },
      ],
      [{ email: "gary@x.com", opted_in: false }],
    );
    expect(list).toHaveLength(3);
    const ann = list.find((c) => c.phone === "+18684884248")!;
    expect(ann).toMatchObject({
      orders: 5,
      spent: 500,
      firstOrder: "2026-07-01T12:00:00Z",
      optIn: true,
    });
    expect(ann.sources.sort()).toEqual(["account", "old_site", "order"]);
    expect(ann.segments).toEqual(
      expect.arrayContaining(["regular", "opted_in", "accounts", "old_site"]),
    );
    const gary = list.find((c) => c.name === "Gone Gary")!;
    expect(gary.segments).toEqual(expect.arrayContaining(["lapsed", "old_site"]));
    expect(gary.segments).not.toContain("opted_in");
    const wendy = list.find((c) => c.name === "Walk-in Wendy")!;
    expect(wendy).toMatchObject({ orders: 0, notes: ["Likes the beet juice"], manualIds: ["m1"] });
  });

  it("lets a checkout 'no' override an account 'yes'", () => {
    const [c] = buildCustomers(
      [],
      [],
      now,
      [
        {
          source: "account",
          name: "Ann",
          phone: null,
          email: "ann@x.com",
          at: "2026-11-01T12:00:00Z",
          optIn: true,
        },
      ],
      [{ email: "Ann@x.com", opted_in: false }],
    );
    expect(c!.optIn).toBe(false);
    expect(c!.segments).not.toContain("opted_in");
  });
});
