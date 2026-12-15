/**
 * Christmas treats as page products: one card per product, with the size or
 * flavour chosen on the order sheet. Prices come from CHRISTMAS in site-facts,
 * so the chat assistant and the page always agree.
 *
 * Treat orders are order requests: they go to the message board (Admin > Chats)
 * with the customer's name and WhatsApp, and Cathy confirms on WhatsApp.
 */
import { CHRISTMAS } from "./site-facts";
import { ttParts } from "./fulfillment";

export type TreatKey = "package" | "rum-cake" | "pastelles" | "juice" | "chow-chow";

export type TreatOption = { id: string; label: string; price: number };

export type TreatProduct = {
  key: TreatKey;
  name: string;
  blurb: string;
  unit: string;
  /** Sizes change the price; the first one is the default. */
  sizes: TreatOption[];
  /** Choices that do not change the price (juice flavour, sauce). */
  choices?: { label: string; options: string[] }[];
};

const item = (id: string) => {
  const found = CHRISTMAS.items.find((i) => i.id === id);
  if (!found) throw new Error(`Unknown Christmas item ${id}`);
  return found;
};

export const JUICE_FLAVOURS = ["Sorrel", "Orange", "Grapefruit"];
export const PACKAGE_SAUCES = ["Chow chow", "Pepper sauce"];

export const TREATS: TreatProduct[] = [
  {
    key: "package",
    name: CHRISTMAS.package.name,
    blurb: `Everything for the Christmas table in one order: ${CHRISTMAS.package.includes.join(", ")}.`,
    unit: "per package",
    sizes: [{ id: "package", label: "Package", price: CHRISTMAS.package.price }],
    choices: [
      { label: "Juice", options: JUICE_FLAVOURS },
      { label: "Sauce", options: PACKAGE_SAUCES },
    ],
  },
  {
    key: "rum-cake",
    name: "Black Rum Cake",
    blurb: "Dark, moist and soaked the old-time way. Pick the size for your table.",
    unit: "each",
    sizes: [
      { id: "rum-cake-9", label: '9"', price: item("rum-cake-9").price },
      { id: "rum-cake-12", label: '12"', price: item("rum-cake-12").price },
    ],
  },
  {
    key: "pastelles",
    name: "Pastelles",
    blurb: "Hand-wrapped in banana leaf, sold by the dozen.",
    unit: "per dozen",
    sizes: [{ id: "pastelles", label: "Dozen", price: item("pastelles").price }],
  },
  {
    key: "juice",
    name: "Christmas Juices",
    blurb: "Fresh sorrel, orange or grapefruit in a 2 L bottle.",
    unit: "per 2 L",
    sizes: [{ id: "juice-2l", label: "2 L", price: item("juice-2l").price }],
    choices: [{ label: "Flavour", options: JUICE_FLAVOURS }],
  },
  {
    key: "chow-chow",
    name: "Chow Chow",
    blurb: "Tangy, crunchy and made for your ham and pastelles.",
    unit: "per jar",
    sizes: [{ id: "chow-chow", label: "Jar", price: item("chow-chow").price }],
  },
];

export const treat = (key: TreatKey) => TREATS.find((t) => t.key === key)!;

/** Lowest price, for "from $150" labels. */
export const fromPrice = (p: TreatProduct) => Math.min(...p.sizes.map((s) => s.price));

export type TreatLine = { key: TreatKey; size: string; choices: Record<string, string>; qty: number };

export const lineKey = (l: Omit<TreatLine, "qty">) =>
  [l.key, l.size, ...Object.entries(l.choices).sort().map(([k, v]) => `${k}=${v}`)].join("|");

export function linePrice(l: TreatLine) {
  const size = treat(l.key).sizes.find((s) => s.id === l.size) ?? treat(l.key).sizes[0];
  return size.price * l.qty;
}

export const orderTotal = (lines: TreatLine[]) => lines.reduce((sum, l) => sum + linePrice(l), 0);
export const orderCount = (lines: TreatLine[]) => lines.reduce((sum, l) => sum + l.qty, 0);

/** Adds a line, or adds to the quantity of the same product, size and choices. */
export function addLine(lines: TreatLine[], add: TreatLine): TreatLine[] {
  const k = lineKey(add);
  const i = lines.findIndex((l) => lineKey(l) === k);
  if (i === -1) return [...lines, { ...add, qty: Math.max(1, Math.min(50, add.qty)) }];
  return lines.map((l, j) => (j === i ? { ...l, qty: Math.min(50, l.qty + add.qty) } : l));
}

export function setQty(lines: TreatLine[], index: number, qty: number): TreatLine[] {
  if (qty <= 0) return lines.filter((_, j) => j !== index);
  return lines.map((l, j) => (j === index ? { ...l, qty: Math.min(50, qty) } : l));
}

/** "2 × Black Rum Cake 12"", with flavour or sauce in brackets. */
export function lineLabel(l: TreatLine) {
  const p = treat(l.key);
  const size = p.sizes.find((s) => s.id === l.size);
  const sizeText = p.sizes.length > 1 && size ? ` ${size.label}` : "";
  const extra = Object.entries(l.choices).map(([k, v]) => `${k.toLowerCase()}: ${v}`).join(", ");
  return `${l.qty} × ${p.name}${sizeText}${extra ? ` (${extra})` : ""}`;
}

export type TreatCustomer = {
  name: string;
  phone: string;
  method: "Pickup" | "Delivery";
  date: string;
  area: string;
  notes: string;
};

/** The order as one message for the message board. Under 1,200 characters, the board's line limit. */
export function orderMessage(lines: TreatLine[], c: TreatCustomer) {
  const text = [
    "CHRISTMAS TREAT ORDER (from the Christmas page)",
    ...lines.map((l) => `- ${lineLabel(l)}: $${linePrice(l)}`),
    `Total: $${orderTotal(lines)} TTD (before any delivery fee)`,
    `Name: ${c.name}`,
    `WhatsApp: ${c.phone}`,
    `${c.method}${c.date ? ` on ${treatDateLabel(c.date)}` : ""}${c.method === "Delivery" && c.area ? ` to ${c.area}` : ""}`,
    c.notes ? `Notes: ${c.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return text.slice(0, 1200);
}

export const treatDateLabel = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** Days a customer can ask for: from tomorrow up to the cutoff (Trinidad time). */
export function treatDates(now = new Date()): string[] {
  const p = ttParts(now);
  const out: string[] = [];
  const start = Date.UTC(p.year, p.month - 1, p.day) + 86_400_000;
  for (let t = start; ; t += 86_400_000) {
    const iso = new Date(t).toISOString().slice(0, 10);
    if (iso > CHRISTMAS.orderCutoff) break;
    out.push(iso);
    if (out.length > 60) break;
  }
  return out;
}

/** Treat orders are open until the end of the cutoff day in Trinidad. */
export function treatsOpen(now = new Date()) {
  const p = ttParts(now);
  const today = `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
  return today <= CHRISTMAS.orderCutoff;
}

/** Milliseconds until a Trinidad local time (UTC-4, no daylight saving). */
export function msUntilTT(isoDate: string, hour: number, now = new Date()) {
  return Date.parse(`${isoDate}T${String(hour).padStart(2, "0")}:00:00-04:00`) - now.getTime();
}

export function splitCountdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}
