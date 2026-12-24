/**
 * Builds the website assistant's prompt for each message from:
 *  - the brand brain (src/brain/*.md): core voice and rules every time, plus only
 *    the topic files the customer's question needs;
 *  - live hard facts and the menu from site-facts.ts and menu-data.ts, so prices,
 *    days and this week's meals can never drift from the website.
 */
import type { BrainFile } from "./brain";
import { selectBrainFiles } from "./brain";
import { CHRISTMAS, FACTS, SITE_URL, christmasFactsText } from "./site-facts";
import { ttParts, nextSaladDays } from "./fulfillment";
import { currentMenuWeekMonday, mealsForDate, menuForDate, menuWeekLabel } from "./menu-rotation";
import { JUICES, MENU_A_MEALS, MENU_B_MEALS, SALADS, type MenuItem } from "./menu-data";

/** Marker the model adds when a person should take over; the widget turns it into a WhatsApp button. */
export const HANDOFF_TOKEN = "[HANDOFF]";
/** Marker for a conversation that is about placing an order (unlocks the WhatsApp link). */
export const ORDER_TOKEN = "[ORDER]";
/** Marker for "an order was chosen or Cathy must follow up": the chat asks for name and contact. */
export const CONTACT_TOKEN = "[CONTACT]";
const TOKENS = [HANDOFF_TOKEN, ORDER_TOKEN, CONTACT_TOKEN];

function stripTokens(text: string) {
  return TOKENS.reduce((t, tok) => t.replaceAll(tok, ""), text);
}

const ttToday = (now: Date) => {
  const p = ttParts(now);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${p.year}-${two(p.month)}-${two(p.day)}`;
};
const LAST_CHRISTMAS_DAY = [CHRISTMAS.orderCutoff, ...CHRISTMAS.lunches.map((l) => l.date)].sort().at(-1)!;

/** Christmas treat orders are still open (until the 23 December cutoff). */
export function christmasSaleOpen(now = new Date()) {
  return ttToday(now) <= CHRISTMAS.orderCutoff;
}

/** The Christmas topic rides along with every message until the last Christmas lunch day. */
export function christmasSeason(now = new Date()) {
  return ttToday(now) <= LAST_CHRISTMAS_DAY;
}

export type ChatTurn = { role: "user" | "assistant"; content: string };

export const CHAT_LIMITS = {
  maxTurns: 10,
  maxCharsPerMessage: 600,
} as const;

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function nowLine(now: Date) {
  const p = ttParts(now);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${DAYS[p.weekday]} ${p.year}-${two(p.month)}-${two(p.day)}, ${two(p.hour)}:${two(p.minute)} Trinidad time`;
}

const dish = (i: MenuItem) => `- ${i.name}${i.fixedSize ? ` (${i.fixedSize})` : ""}: ${i.description}`;

function factsBlock() {
  return [
    `- Order days: ${FACTS.orderDays}. Cutoff: ${FACTS.cutoff}. Book ${FACTS.bookAhead}.`,
    `- Prices: salads ${FACTS.prices.salad}; meals ${FACTS.prices.meal}; juices ${FACTS.prices.juice}; ginger shots ${FACTS.prices.gingerShot}. ${FACTS.prices.premiumProtein}.`,
    `- Proteins: ${FACTS.proteins}.`,
    `- Delivery: ${FACTS.delivery}. Fees: ${FACTS.deliveryFees}.`,
    `- Pickup: ${FACTS.pickup.join("; ")}.`,
    `- Minimums: ${FACTS.minimums}`,
    `- How to order: ${FACTS.ordering} Salads ${SITE_URL}/salads, meals ${SITE_URL}/meals, juices ${SITE_URL}/juices.`,
    `- WhatsApp/phone ${FACTS.phone}, Instagram ${FACTS.instagramHandle}.`,
  ].join("\n");
}

function menuBlock(now: Date) {
  const monday = currentMenuWeekMonday(now);
  const current = menuForDate(monday);
  const other = current === "A" ? "B" : "A";
  const next = nextSaladDays(1, now)[0];
  return [
    `Next order day still open: ${next ? next.label : "see the website"}.`,
    `Holiday break: salad and meal deliveries stopped after Friday 11 December 2026 and restart Monday 4 January 2027. Customers can order now for 4 January or later. The only food made on Friday 18 December is the Christmas Lunch.`,
    ``,
    `Meals this week, ${menuWeekLabel(monday)} (Menu ${current}):`,
    ...mealsForDate(monday).map(dish),
    ``,
    `Meals the week after (Menu ${other}; the two menus keep alternating, switching Fridays at 8 AM; customers pick a date on the website to see that week's meals):`,
    ...(other === "A" ? MENU_A_MEALS : MENU_B_MEALS).map(dish),
    ``,
    `Salads (every order day):`,
    ...SALADS.map(dish),
    ``,
    `Juices and shots (every order day):`,
    ...JUICES.map(dish),
  ].join("\n");
}

/** The customer's latest words, used to choose which brain topics to load. */
export function topicQuery(turns: ChatTurn[]) {
  return turns
    .filter((t) => t.role === "user")
    .slice(-2)
    .map((t) => t.content)
    .join(" ");
}

export function buildChatSystemPrompt(brain: BrainFile[], query: string, now = new Date()) {
  const season = christmasSeason(now);
  const xmas = brain.find((f) => f.name === "christmas");
  // Once the season is over the Christmas topic stays out, even when someone asks about it.
  const files = selectBrainFiles(brain, query).filter((f) => season || f !== xmas);
  if (xmas && season && !files.includes(xmas)) files.push(xmas);
  const core = files.filter((f) => f.always);
  const topics = files.filter((f) => !f.always);
  return [
    ...core.map((f) => f.body),
    `RIGHT NOW: ${nowLine(now)}.`,
    `# Key facts\n${factsBlock()}`,
    `# Menu\n${menuBlock(now)}`,
    season
      ? `# Christmas menu\n${christmasFactsText()}${christmasSaleOpen(now) ? "" : "\nChristmas TREAT orders are now CLOSED (lunches follow their own dates)."}`
      : `# Christmas menu\nThe Christmas ${CHRISTMAS.year} menu (lunch, rum cake, pastelles, sorrel, chow chow, package) is finished and can no longer be ordered. There is no Christmas page. If asked, say so kindly and offer salads, meals and juices. For a Christmas order already placed, hand over to Cathy.`,
    ...topics.map((f) => `# ${f.title}\n${f.body.replace(/^#/gm, "##")}`),
  ].join("\n\n");
}

/** Trim and bound the conversation the browser sends before it reaches the model. */
export function sanitizeTurns(input: unknown): ChatTurn[] {
  if (!Array.isArray(input)) throw new Error("Invalid conversation");
  const turns = input
    .filter(
      (t): t is ChatTurn =>
        !!t &&
        typeof t === "object" &&
        ((t as ChatTurn).role === "user" || (t as ChatTurn).role === "assistant") &&
        typeof (t as ChatTurn).content === "string",
    )
    .map((t) => ({
      role: t.role,
      content: stripTokens(t.content).trim().slice(0, CHAT_LIMITS.maxCharsPerMessage),
    }))
    .filter((t) => t.content.length > 0)
    .slice(-CHAT_LIMITS.maxTurns);
  if (turns.length === 0 || turns[turns.length - 1].role !== "user") throw new Error("Ask a question first.");
  return turns;
}

/** Remove anything that would list Cathy's number or a WhatsApp link inside the chat. */
export function scrubContact(text: string) {
  return text
    .replace(/https?:\/\/(api\.)?wa\.me\/\S*/gi, "")
    .replace(/wa\.me\/\S*/gi, "")
    .replace(/(\+?1[\s-]?)?(\(?868\)?[\s-]?)?488[\s-]?4248/g, "Cathy")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export type ParsedReply = { text: string; handoff: boolean; order: boolean; contact: boolean; failed?: boolean };

/**
 * Tap-to-choose answers. The assistant writes a question, then on the next line
 * [OPTIONS: Sorrel | Orange | Grapefruit]; the chat shows each choice as a button.
 */
const OPTIONS_RE = /\[OPTIONS?:([^\]\n]*)\]/gi;
const MAX_OPTIONS = 8;

export type ReplyPart = { kind: "text"; text: string } | { kind: "options"; question: string; options: string[] };

/** The question an options line answers: the last line of text before it, without its number. */
function questionOf(text: string) {
  const line = text.trim().split("\n").pop() ?? "";
  return line
    .replace(/^\s*(\d+[.)]|[-*•])\s*/, "")
    .replace(/[:?]\s*$/, "")
    .trim()
    .slice(0, 60);
}

/** Split a reply into plain text and groups of choices, in the order they appear. */
export function splitOptions(content: string): ReplyPart[] {
  const parts: ReplyPart[] = [];
  let last = 0;
  for (const m of content.matchAll(OPTIONS_RE)) {
    const before = content.slice(last, m.index).replace(/\s+$/, "");
    const options = [...new Set(m[1].split("|").map((o) => o.trim().slice(0, 40)).filter(Boolean))].slice(0, MAX_OPTIONS);
    if (before.trim()) parts.push({ kind: "text", text: before.replace(/^\s*\n/, "") });
    if (options.length) parts.push({ kind: "options", question: questionOf(before), options });
    last = (m.index ?? 0) + m[0].length;
  }
  const rest = content.slice(last).trim();
  if (rest) parts.push({ kind: "text", text: rest });
  return parts;
}

/** Split the model's reply into display text and flags. */
export function parseReply(raw: string): ParsedReply {
  return {
    text: scrubContact(stripTokens(raw)),
    handoff: raw.includes(HANDOFF_TOKEN),
    order: raw.includes(ORDER_TOKEN),
    contact: raw.includes(CONTACT_TOKEN),
  };
}
