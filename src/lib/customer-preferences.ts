/**
 * What a customer tends to ask for, pulled from their past orders:
 * allergies, ingredients they leave out, item requests, proteins, sizes,
 * order notes and drop-off instructions. Each entry counts how often it came up.
 */

export type PrefOrder = {
  id: string;
  simple_status: string;
  fulfillment: string | null;
  pickup_location: string | null;
  delivery_address: string | null;
  required_fulfillment_date: string | null;
  notes: string | null;
  allergy_info: string | null;
  drop_off_instructions: string | null;
  created_at: string;
};

export type PrefItem = {
  order_id: string;
  product_name: string;
  quantity: number;
  protein: string | null;
  size: string | null;
  excluded_ingredients: string | null;
  item_instructions: string | null;
};

export type Tally = { text: string; count: number };

export type CustomerPreferences = {
  allergies: Tally[];
  leavesOut: Tally[];
  itemRequests: Tally[];
  proteins: Tally[];
  sizes: Tally[];
  favourites: Tally[];
  orderNotes: Tally[];
  dropOff: Tally[];
  usualDay: string | null;
  usualFulfillment: string | null;
  lastAddress: string | null;
  lastPickup: string | null;
};

const NOTHING = /^(none|no|n\/a|na|nil|-|nothing|no allergies)\.?$/i;

/** Case-insensitive tally that keeps the first spelling it saw. */
function tally(values: (string | null | undefined)[], split = false, weights?: number[]): Tally[] {
  const map = new Map<string, Tally>();
  values.forEach((raw, i) => {
    if (!raw) return;
    const parts = split ? raw.split(/[,;\n]+/) : [raw];
    for (const p of parts) {
      const text = p.trim().replace(/\s+/g, " ");
      if (!text || NOTHING.test(text)) continue;
      const key = text.toLowerCase();
      const row = map.get(key) ?? { text, count: 0 };
      row.count += weights?.[i] ?? 1;
      map.set(key, row);
    }
  });
  return [...map.values()].sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function customerPreferences(orders: PrefOrder[], items: PrefItem[]): CustomerPreferences {
  const live = orders.filter((o) => o.simple_status !== "cancelled");
  const liveIds = new Set(live.map((o) => o.id));
  const liveItems = items.filter((i) => liveIds.has(i.order_id));
  const newestFirst = [...live].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const days = tally(
    live.map((o) =>
      o.required_fulfillment_date && /^\d{4}-\d{2}-\d{2}$/.test(o.required_fulfillment_date)
        ? DAYS[new Date(`${o.required_fulfillment_date}T12:00:00Z`).getUTCDay()]!
        : null,
    ),
  );
  const fulfillment = tally(live.map((o) => o.fulfillment));

  return {
    allergies: tally(live.map((o) => o.allergy_info)),
    leavesOut: tally(
      liveItems.map((i) => i.excluded_ingredients),
      true,
    ),
    itemRequests: tally(liveItems.map((i) => i.item_instructions)),
    proteins: tally(liveItems.map((i) => i.protein)),
    sizes: tally(liveItems.map((i) => i.size)),
    favourites: tally(
      liveItems.map((i) => i.product_name),
      false,
      liveItems.map((i) => Number(i.quantity) || 1),
    ).slice(0, 5),
    orderNotes: tally(live.map((o) => o.notes)),
    dropOff: tally(live.map((o) => o.drop_off_instructions)),
    usualDay: days[0]?.text ?? null,
    usualFulfillment: fulfillment[0]?.text ?? null,
    lastAddress:
      newestFirst.find((o) => o.delivery_address?.trim())?.delivery_address?.trim() ?? null,
    lastPickup: newestFirst.find((o) => o.pickup_location?.trim())?.pickup_location?.trim() ?? null,
  };
}
