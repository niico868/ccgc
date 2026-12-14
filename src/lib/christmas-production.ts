/** Christmas lunch production totals, by day and combined. Pure, so it is tested. */
import { CHRISTMAS_LUNCHES, CHRISTMAS_LUNCH_PROTEINS } from "./menu-data";

export type ProductionOrder = {
  id: string;
  order_ref?: string | null;
  customer_name?: string | null;
  required_fulfillment_date: string | null;
  simple_status?: string | null;
  fulfillment?: string | null;
  items: unknown;
};

export type ProductionDay = {
  date: string;
  name: string;
  byProtein: Record<string, number>;
  total: number;
  orders: number;
};

type Item = { itemId?: string; id?: string; category?: string; protein?: string; quantity?: number | string };

export function christmasProduction(orders: ProductionOrder[]) {
  const days: ProductionDay[] = CHRISTMAS_LUNCHES.map((l) => ({
    date: l.date!,
    name: l.name,
    byProtein: Object.fromEntries(CHRISTMAS_LUNCH_PROTEINS.map((p) => [p, 0])),
    total: 0,
    orders: 0,
  }));
  const byId = new Map(CHRISTMAS_LUNCHES.map((l, i) => [l.id, days[i]]));

  for (const o of orders) {
    if (o.simple_status === "cancelled") continue;
    const items = Array.isArray(o.items) ? (o.items as Item[]) : [];
    const touched = new Set<ProductionDay>();
    for (const it of items) {
      const day = byId.get(it.itemId ?? it.id ?? "");
      if (!day) continue;
      const qty = Number(it.quantity) || 0;
      // Orders placed before the protein list changed keep their own protein.
      const protein = it.protein?.trim() || "Not chosen";
      day.byProtein[protein] = (day.byProtein[protein] ?? 0) + qty;
      day.total += qty;
      touched.add(day);
    }
    touched.forEach((d) => (d.orders += 1));
  }

  const combined: Record<string, number> = {};
  for (const d of days) for (const [p, n] of Object.entries(d.byProtein)) combined[p] = (combined[p] ?? 0) + n;
  return {
    days,
    combined: { byProtein: combined, total: days.reduce((s, d) => s + d.total, 0), orders: days.reduce((s, d) => s + d.orders, 0) },
  };
}
