/**
 * Christmas lunch rules, shared by the menu cards, basket, checkout, the order
 * server function and (mirrored in SQL) the database. Each Christmas lunch is
 * made on one fixed day; choosing the item sets the delivery or pickup date.
 */
import { inSaladPause, ttParts } from "./fulfillment";
import { CHRISTMAS_LUNCHES, type MenuItem } from "./menu-data";

type Line = { itemId: string; category: string };

export const isChristmasLunch = (line: { itemId?: string; id?: string; category?: string }) =>
  line.category === "christmas" || (line.itemId ?? line.id ?? "").startsWith("xmas-lunch-");

export function christmasLunchById(id: string): MenuItem | undefined {
  return CHRISTMAS_LUNCHES.find((l) => l.id === id);
}

/** The day a Christmas lunch line is made, or undefined for any other item. */
export function lunchDate(line: { itemId: string }) {
  return christmasLunchById(line.itemId)?.date;
}

const todayTT = (now: Date) => {
  const p = ttParts(now);
  return { iso: `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`, hour: p.hour };
};

/** Christmas orders close at 11:59 PM Trinidad time the day before the order day (Cathy, 17 Dec 2026). */
export function christmasDayOpen(date: string, now = new Date()) {
  return date > todayTT(now).iso;
}

/** When orders for a Christmas day close, in words: "tonight, 11:59 PM" on the last day, else "11:59 PM Thursday 17 December". */
export function christmasCutoffLabel(date: string, now = new Date()) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  const dayBefore = d.toISOString().slice(0, 10);
  if (dayBefore === todayTT(now).iso) return "tonight, 11:59 PM";
  return `11:59 PM ${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}`;
}

/** No delivery for Christmas orders right now: lunches and treats are pickup in Trincity only. */
export const CHRISTMAS_PICKUP = "Trincity (2 PM to 5 PM)";
export const isChristmasOrder = (lines: { itemId?: string; id?: string; category?: string }[]) =>
  lines.some((l) => isChristmasLunch(l) || isChristmasTreat(l));

/** Christmas lunch days still open for orders, for the date list and promo strip. */
export function openChristmasLunches(now = new Date()) {
  return CHRISTMAS_LUNCHES.filter((l) => l.date && christmasDayOpen(l.date, now));
}

export const christmasDayLabel = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/** The one date a basket's Christmas lunches need, or an error message if they disagree. */
export function basketChristmasDate(lines: Line[]): { date?: string; error?: string } {
  const dates = [...new Set(lines.filter(isChristmasLunch).map((l) => lunchDate(l) ?? "unknown"))];
  if (dates.length === 0) return {};
  if (dates.includes("unknown")) return { error: "This Christmas lunch is no longer on the menu. Please remove it." };
  if (dates.length > 1)
    return { error: "These Christmas lunches are made on different days. Please place them as two separate orders." };
  return { date: dates[0] };
}

/**
 * True when the date is only open because of a Christmas lunch: a lunch day that
 * is not a Mon/Wed/Fri, or one inside the salad holiday pause (Fri 18 Dec).
 * On these days only the Christmas lunch is made.
 */
export const isChristmasOnlyDate = (date: string) =>
  CHRISTMAS_LUNCHES.some((l) => l.date === date) &&
  (inSaladPause(date) || ![1, 3, 5].includes(new Date(`${date}T12:00:00Z`).getUTCDay()));

/* ---------------- Christmas treats ---------------- */

/** Last day treats are made and handed over. Mirrors the SQL in 20261214120000_christmas_treats.sql. */
export const TREATS_LAST_DAY = "2026-12-23";

export const isChristmasTreat = (line: { itemId?: string; id?: string; category?: string }) =>
  line.category === "treat" || (line.itemId ?? line.id ?? "").startsWith("xmas-treat-");

/**
 * Days a treat order can be for: tomorrow up to 23 December (Trinidad time).
 * Cathy confirms the exact time on WhatsApp.
 */
export function treatDays(now = new Date()): { value: string; label: string }[] {
  const t = todayTT(now);
  const [y, m, d] = t.iso.split("-").map(Number);
  const out: { value: string; label: string }[] = [];
  for (let i = 1; i < 40; i++) {
    const day = new Date(Date.UTC(y, m - 1, d + i));
    const value = day.toISOString().slice(0, 10);
    if (value > TREATS_LAST_DAY) break;
    out.push({ value, label: christmasDayLabel(value) });
  }
  return out;
}

export const treatsOpen = (now = new Date()) => treatDays(now).length > 0;

/** Basket rule for treats. Returns an error message, or nothing when the basket is fine. */
export function treatBasketError(lines: { itemId: string; category: string }[], date: string, now = new Date()): string | undefined {
  if (!lines.some(isChristmasTreat)) return;
  if (lines.some((l) => !isChristmasTreat(l) && !isChristmasLunch(l)))
    return "Christmas treats can't share a basket with salads, meals or juices. Please place them as two orders.";
  // With a Christmas lunch the treats come on the lunch day, which the lunch rules already check.
  if (lines.some(isChristmasLunch)) return;
  if (!treatDays(now).some((d) => d.value === date))
    return "Choose a pickup day for your Christmas treats, up to Wednesday 23 December. Orders close 11:59 PM the day before.";
}
