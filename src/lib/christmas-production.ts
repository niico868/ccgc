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

type Item = { itemId?: string; id?: string; name?: string; category?: string; protein?: string; size?: string; quantity?: number | string };

/** One line of the treats list: the treat, its choice or size, and how many. */
export type TreatLine = { name: string; detail: string; qty: number };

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
      // A lunch carries two picks ("Chicken + Ham"); each is tallied on its own.
      const picks = (it.protein ?? "").split(/\s*\+\s*/).map((p) => p.trim()).filter(Boolean);
      for (const protein of picks.length ? picks : ["Not chosen"]) day.byProtein[protein] = (day.byProtein[protein] ?? 0) + qty;
      day.total += qty;
      touched.add(day);
    }
    touched.forEach((d) => (d.orders += 1));
  }

  // Christmas treats, by treat and choice, across every day up to the 23rd.
  const treatMap = new Map<string, TreatLine>();
  for (const o of orders) {
    if (o.simple_status === "cancelled") continue;
    const items = Array.isArray(o.items) ? (o.items as Item[]) : [];
    for (const it of items) {
      if (it.category !== "treat") continue;
      const name = it.name?.trim() || "Christmas treat";
      const detail = [it.protein, it.size].filter(Boolean).join(" · ");
      const key = `${name}|${detail}`;
      const line = treatMap.get(key) ?? { name, detail, qty: 0 };
      line.qty += Number(it.quantity) || 0;
      treatMap.set(key, line);
    }
  }
  const treats = [...treatMap.values()].sort((a, b) => a.name.localeCompare(b.name) || a.detail.localeCompare(b.detail));

  const combined: Record<string, number> = {};
  for (const d of days) for (const [p, n] of Object.entries(d.byProtein)) combined[p] = (combined[p] ?? 0) + n;
  return {
    days,
    treats,
    combined: { byProtein: combined, total: days.reduce((s, d) => s + d.total, 0), orders: days.reduce((s, d) => s + d.orders, 0) },
  };
}
