/**
 * CCGC loyalty points.
 * Every complete batch of 5 salads or meals earns 10 points.
 * Every complete batch of 6 juices or shots earns 5.5 points.
 */
export const POINTS_PER_FOOD_BATCH = 10;
export const POINTS_PER_DRINK_BATCH = 5.5;

export function pointsFor(foodQty: number, drinkQty: number): number {
  return Math.floor(foodQty / 5) * POINTS_PER_FOOD_BATCH
    + Math.floor(drinkQty / 6) * POINTS_PER_DRINK_BATCH;
}

/** Points shown without a trailing ".0" (for example 10 and 15.5). */
export const fmtPoints = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** A whole number with commas, for example 1,140. */
export const num = (n: number) => n.toLocaleString("en-TT");

/** Points on an account: every order that was not cancelled, plus any our team added by hand. */
export const pointsBalance = (
  orders: { status: string; loyalty_points: number | null }[],
  added = 0,
) =>
  orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.loyalty_points ?? 0), added);

/** When points can first be used, as the owner announced it. */
export const REDEEM_FROM = "the final weekend of March 2027";

/** Dollars off for one point, set by the owner on 2026-12-25. */
export const POINT_VALUE = 1;

/** What points are worth in dollars, for example $775 and $15.50. */
export const pointsValue = (points: number) => {
  const dollars = points * POINT_VALUE;
  const cents = Number.isInteger(dollars) ? 0 : 2;
  return "$" + dollars.toLocaleString("en-TT", { minimumFractionDigits: cents, maximumFractionDigits: cents });
};

/** How many salads and meals, and juices and shots, an order holds. These are the items that earn points. */
export function countItems(items: unknown): { food: number; drink: number } {
  const count = { food: 0, drink: 0 };
  for (const it of (Array.isArray(items) ? items : []) as { category?: string; quantity?: number }[]) {
    const qty = Number(it?.quantity) || 0;
    if (it?.category === "salad" || it?.category === "meal") count.food += qty;
    else if (it?.category === "juice") count.drink += qty;
  }
  return count;
}
