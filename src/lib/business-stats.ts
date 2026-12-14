import { normalizePhone } from "@/lib/whatsapp";

/**
 * Pure helpers behind the admin Dashboard and Customers tabs.
 * Everything is derived from orders, order items and checkout attempts,
 * so there is no separate customer table to keep in sync.
 */

export type StatsOrder = {
  id: string;
  order_ref?: string | null;
  customer_name: string | null;
  phone: string | null;
  email: string | null;
  total: number | string;
  simple_status: "pending" | "done" | "cancelled" | string;
  payment_received?: boolean | null;
  required_fulfillment_date?: string | null;
  created_at: string;
};

export type StatsItem = {
  order_id: string;
  product_name: string;
  quantity: number;
  line_total: number | string;
};

export type StatsAttempt = {
  stage: string;
  customer_name: string | null;
  phone: string | null;
  email: string | null;
  total: number | string | null;
  updated_at: string | null;
};

const TT_TZ = "America/Port_of_Spain";
const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD in Trinidad time. */
export function ttDay(d: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TT_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(typeof d === "string" ? new Date(d) : d);
}

function num(v: number | string | null | undefined): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

const counts = (o: StatsOrder) => o.simple_status !== "cancelled";

export type PeriodStats = { orders: number; revenue: number };

export type SalesStats = {
  today: PeriodStats;
  last7: PeriodStats;
  last30: PeriodStats;
  thisMonth: PeriodStats;
  allTime: PeriodStats;
  averageOrder: number;
  pendingOrders: number;
  unpaidAmount: number;
  unpaidOrders: number;
  cancelledLast30: number;
  topItems: { name: string; quantity: number; revenue: number }[];
  weekly: { weekStart: string; revenue: number; orders: number }[];
  byFulfillmentDay: { day: string; orders: number }[];
};

function sum(list: StatsOrder[]): PeriodStats {
  return {
    orders: list.length,
    revenue: Math.round(list.reduce((t, o) => t + num(o.total), 0) * 100) / 100,
  };
}

/** Monday (YYYY-MM-DD) of the Trinidad-time week containing `day`. */
export function weekStart(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  const back = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - back);
  return dt.toISOString().slice(0, 10);
}

export function computeSalesStats(
  orders: StatsOrder[],
  items: StatsItem[],
  now = new Date(),
  weeks = 8,
): SalesStats {
  const live = orders.filter(counts);
  const today = ttDay(now);
  const month = today.slice(0, 7);
  const t = now.getTime();
  const since = (days: number) =>
    live.filter((o) => t - new Date(o.created_at).getTime() < days * DAY_MS);

  const last30Orders = since(30);
  const last30Ids = new Set(last30Orders.map((o) => o.id));
  const itemMap = new Map<string, { name: string; quantity: number; revenue: number }>();
  for (const it of items) {
    if (!last30Ids.has(it.order_id)) continue;
    const key = it.product_name.trim();
    const row = itemMap.get(key) ?? { name: key, quantity: 0, revenue: 0 };
    row.quantity += num(it.quantity);
    row.revenue += num(it.line_total);
    itemMap.set(key, row);
  }
  const topItems = [...itemMap.values()]
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 8);

  const thisWeek = weekStart(today);
  const weekly: SalesStats["weekly"] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(`${thisWeek}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - i * 7);
    weekly.push({ weekStart: d.toISOString().slice(0, 10), revenue: 0, orders: 0 });
  }
  const weekIndex = new Map(weekly.map((w, i) => [w.weekStart, i]));
  for (const o of live) {
    const idx = weekIndex.get(weekStart(ttDay(o.created_at)));
    if (idx === undefined) continue;
    weekly[idx]!.revenue += num(o.total);
    weekly[idx]!.orders += 1;
  }
  weekly.forEach((w) => {
    w.revenue = Math.round(w.revenue * 100) / 100;
  });

  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const dayCounts = new Map<string, number>();
  for (const o of last30Orders) {
    const iso = o.required_fulfillment_date;
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) continue;
    const name = dayNames[new Date(`${iso}T12:00:00Z`).getUTCDay()]!;
    dayCounts.set(name, (dayCounts.get(name) ?? 0) + 1);
  }
  const byFulfillmentDay = dayNames
    .filter((d) => dayCounts.has(d))
    .map((day) => ({ day, orders: dayCounts.get(day)! }));

  const unpaid = live.filter((o) => !o.payment_received);
  const all = sum(live);
  return {
    today: sum(live.filter((o) => ttDay(o.created_at) === today)),
    last7: sum(since(7)),
    last30: sum(last30Orders),
    thisMonth: sum(live.filter((o) => ttDay(o.created_at).startsWith(month))),
    allTime: all,
    averageOrder: all.orders ? Math.round((all.revenue / all.orders) * 100) / 100 : 0,
    pendingOrders: live.filter((o) => o.simple_status === "pending").length,
    unpaidAmount: sum(unpaid).revenue,
    unpaidOrders: unpaid.length,
    cancelledLast30: orders.filter(
      (o) => o.simple_status === "cancelled" && t - new Date(o.created_at).getTime() < 30 * DAY_MS,
    ).length,
    topItems,
    weekly,
    byFulfillmentDay,
  };
}

/* ───────────────────────────── Customers ───────────────────────────── */

export type Segment =
  | "all"
  | "new"
  | "regular"
  | "lapsed"
  | "unfinished"
  | "has_email"
  | "opted_in"
  | "accounts"
  | "old_site";

export const SEGMENTS: { id: Segment; label: string; help: string }[] = [
  {
    id: "all",
    label: "Everyone",
    help: "Everyone you know about: orders, checkouts, accounts, the old site and people you added.",
  },
  {
    id: "new",
    label: "New (1 order)",
    help: "Ordered once. A good time for a thank-you and a reason to come back.",
  },
  {
    id: "regular",
    label: "Regulars (3+ orders)",
    help: "Your loyal customers. Good for early access and thank-yous.",
  },
  {
    id: "lapsed",
    label: "Haven't ordered in 30+ days",
    help: "Ordered before but not in the last 30 days. Good for a 'we miss you'.",
  },
  {
    id: "unfinished",
    label: "Unfinished checkout",
    help: "Started a checkout in the last 30 days and has not ordered since.",
  },
  { id: "has_email", label: "Has an email", help: "Customers you can reach by email." },
  {
    id: "opted_in",
    label: "Agreed to offers",
    help: "Ticked 'email me offers' at checkout or sign-up. Group emails only go to these people.",
  },
  { id: "accounts", label: "Has an account", help: "Signed up for an account on the website." },
  {
    id: "old_site",
    label: "From the old site",
    help: "Ordered on the old website before 6 December. Their past orders are counted here.",
  },
];

/** A customer known from somewhere other than this site's orders: an account, the old site, or added by hand. */
export type ExtraContact = {
  source: "account" | "old_site" | "manual";
  id?: string;
  importKey?: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  at: string;
  pastOrders?: number;
  pastSpent?: number;
  firstOrderAt?: string | null;
  lastOrderAt?: string | null;
  optIn?: boolean | null;
  note?: string | null;
};

export type Consent = { email: string; opted_in: boolean };

export type Customer = {
  key: string;
  name: string;
  phone: string | null;
  email: string | null;
  orders: number;
  spent: number;
  firstOrder: string | null;
  lastOrder: string | null;
  lastActivity: string;
  unfinishedAt: string | null;
  unfinishedTotal: number;
  sources: ("order" | "account" | "old_site" | "manual")[];
  optIn: boolean | null;
  notes: string[];
  manualIds: string[];
  /** Ids of this customer's orders on this site, newest first. */
  orderIds: string[];
  /** Keys of their old-site records, to look up old orders. */
  importKeys: string[];
  segments: Segment[];
};

function customerKey(
  phone: string | null,
  email: string | null,
  name: string | null,
): string | null {
  const p = normalizePhone(phone);
  if (p) return `p:${p}`;
  const e = email?.trim().toLowerCase();
  if (e && e.includes("@")) return `e:${e}`;
  const n = name?.trim().toLowerCase();
  return n ? `n:${n}` : null;
}

function later(a: string | null, b: string | null): string | null {
  if (!a) return b;
  if (!b) return a;
  return new Date(a) > new Date(b) ? a : b;
}

/**
 * One row per customer, matched by WhatsApp number first, then email, then name.
 * Cancelled orders do not count toward orders or spend.
 */
export function buildCustomers(
  orders: StatsOrder[],
  attempts: StatsAttempt[],
  now = new Date(),
  extras: ExtraContact[] = [],
  consent: Consent[] = [],
): Customer[] {
  const map = new Map<string, Customer>();
  const emailToKey = new Map<string, string>();

  const touch = (
    key: string,
    name: string | null,
    phone: string | null,
    email: string | null,
    at: string,
  ) => {
    let c = map.get(key);
    if (!c) {
      c = {
        key,
        name: "",
        phone: null,
        email: null,
        orders: 0,
        spent: 0,
        firstOrder: null,
        lastOrder: null,
        lastActivity: at,
        unfinishedAt: null,
        unfinishedTotal: 0,
        sources: [],
        optIn: null,
        notes: [],
        manualIds: [],
        orderIds: [],
        importKeys: [],
        segments: [],
      };
      map.set(key, c);
    }
    // Newest details win, but never replace a value with an empty one.
    const newer = new Date(at) >= new Date(c.lastActivity);
    if (name?.trim() && (newer || !c.name)) c.name = name.trim();
    const p = normalizePhone(phone);
    if (p && (newer || !c.phone)) c.phone = p;
    const e = email?.trim();
    if (e && e.includes("@") && (newer || !c.email)) c.email = e;
    c.lastActivity = later(c.lastActivity, at)!;
    return c;
  };

  const sorted = [...orders].sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const o of sorted) {
    let key = customerKey(o.phone, o.email, o.customer_name);
    if (!key) continue;
    // Same email under an older/other number: keep them as one customer.
    const e = o.email?.trim().toLowerCase();
    if (e && emailToKey.has(e)) key = emailToKey.get(e)!;
    if (e) emailToKey.set(e, key);
    const c = touch(key, o.customer_name, o.phone, o.email, o.created_at);
    if (!c.sources.includes("order")) c.sources.push("order");
    c.orderIds.unshift(o.id);
    if (o.simple_status === "cancelled") continue;
    c.orders += 1;
    c.spent += num(o.total);
    c.firstOrder = c.firstOrder && c.firstOrder < o.created_at ? c.firstOrder : o.created_at;
    c.lastOrder = later(c.lastOrder, o.created_at);
  }

  const cutoff = now.getTime() - 30 * DAY_MS;
  for (const a of attempts) {
    if (a.stage === "submitted" || !a.updated_at) continue;
    let key = customerKey(a.phone, a.email, a.customer_name);
    if (!key) continue;
    const e = a.email?.trim().toLowerCase();
    if (e && emailToKey.has(e)) key = emailToKey.get(e)!;
    const c = touch(key, a.customer_name, a.phone, a.email, a.updated_at);
    if (
      new Date(a.updated_at).getTime() >= cutoff &&
      (!c.lastOrder || new Date(c.lastOrder) < new Date(a.updated_at))
    ) {
      if (!c.unfinishedAt || a.updated_at > c.unfinishedAt) {
        c.unfinishedAt = a.updated_at;
        c.unfinishedTotal = num(a.total);
      }
    }
  }

  for (const x of extras) {
    let key = customerKey(x.phone, x.email, x.name);
    if (!key) continue;
    const e = x.email?.trim().toLowerCase();
    if (e && emailToKey.has(e)) key = emailToKey.get(e)!;
    if (e && !emailToKey.has(e)) emailToKey.set(e, key);
    const c = touch(key, x.name, x.phone, x.email, x.lastOrderAt ?? x.at);
    if (!c.sources.includes(x.source)) c.sources.push(x.source);
    if (x.source === "old_site" && x.pastOrders) {
      c.orders += x.pastOrders;
      c.spent += num(x.pastSpent);
      if (x.firstOrderAt && (!c.firstOrder || x.firstOrderAt < c.firstOrder))
        c.firstOrder = x.firstOrderAt;
      c.lastOrder = later(c.lastOrder, x.lastOrderAt ?? null);
    }
    if (x.source === "account" && x.optIn) c.optIn = true;
    if (x.note?.trim()) c.notes.push(x.note.trim());
    if (x.source === "manual" && x.id) c.manualIds.push(x.id);
    if (x.source === "old_site" && x.importKey) c.importKeys.push(x.importKey);
  }

  // A choice made at checkout is the newest word on offers, so it wins over the account setting.
  const consentByEmail = new Map(consent.map((r) => [r.email.trim().toLowerCase(), r.opted_in]));

  const list = [...map.values()];
  for (const c of list) {
    const ce = c.email?.trim().toLowerCase();
    if (ce && consentByEmail.has(ce)) c.optIn = consentByEmail.get(ce)!;
    c.spent = Math.round(c.spent * 100) / 100;
    if (!c.name) c.name = "Customer";
    // An order placed after the attempt clears it.
    if (c.unfinishedAt && c.lastOrder && new Date(c.lastOrder) >= new Date(c.unfinishedAt))
      c.unfinishedAt = null;
    const segs: Segment[] = ["all"];
    if (c.orders === 1) segs.push("new");
    if (c.orders >= 3) segs.push("regular");
    if (c.lastOrder && new Date(c.lastOrder).getTime() < cutoff) segs.push("lapsed");
    if (c.unfinishedAt) segs.push("unfinished");
    if (c.email) segs.push("has_email");
    if (c.optIn && c.email) segs.push("opted_in");
    if (c.sources.includes("account")) segs.push("accounts");
    if (c.sources.includes("old_site")) segs.push("old_site");
    c.segments = segs;
  }
  return list.sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));
}

/* ───────────────────────────── Messages ───────────────────────────── */

export type MessageTemplate = {
  id: string;
  label: string;
  segment: Segment;
  subject: string;
  body: string;
};

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: "thank_you",
    label: "Thank you for ordering",
    segment: "new",
    subject: "Thank you from Cathy's Clean Green Classics",
    body: "Hi {first_name}, thank you so much for ordering from Cathy's Clean Green Classics! We hope you enjoyed it. This week's menu is up at cathyscleangreenclassics.com whenever you're ready for more. 💚",
  },
  {
    id: "unfinished",
    label: "Finish your order",
    segment: "unfinished",
    subject: "Your order is waiting",
    body: "Hi {first_name}, this is Cathy's Clean Green Classics. We noticed your order didn't go through. Would you like us to help you finish it? Just reply here and we'll sort it out. 💚",
  },
  {
    id: "miss_you",
    label: "We miss you",
    segment: "lapsed",
    subject: "We miss you at Cathy's",
    body: "Hi {first_name}, it's been a while! We've got fresh meals, salads and juices on the menu this week at cathyscleangreenclassics.com. We'd love to feed you again. 💚",
  },
  {
    id: "new_menu",
    label: "New menu this week",
    segment: "all",
    subject: "This week's menu is out",
    body: "Hi {first_name}, this week's menu at Cathy's Clean Green Classics is out! Order by the cutoff at cathyscleangreenclassics.com. 💚",
  },
  {
    id: "regulars",
    label: "Thank you, regulars",
    segment: "regular",
    subject: "Thank you for being a regular",
    body: "Hi {first_name}, thank you for being one of our regulars at Cathy's Clean Green Classics! We really appreciate you. 💚",
  },
];

export function firstName(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return first && first.toLowerCase() !== "customer" ? first : "there";
}

/** Fill {first_name} and {name} in a message for one customer. */
export function personalize(text: string, c: Pick<Customer, "name">): string {
  return text.replace(/\{first_name\}/g, firstName(c.name)).replace(/\{name\}/g, c.name);
}

/* ───────────────────────────── CSV ───────────────────────────── */

function csvCell(v: string | number | null): string {
  const s = v == null ? "" : String(v);
  // A plain phone number like +18684884248 is safe; anything else starting with a formula character is not.
  const safe = /^[=+\-@\t\r]/.test(s) && !/^\+\d+$/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function customersToCsv(list: Customer[]): string {
  const head = [
    "Name",
    "WhatsApp",
    "Email",
    "Orders",
    "Total spent (TTD)",
    "First order",
    "Last order",
    "Groups",
    "Agreed to offers",
    "Notes",
  ];
  const rows = list.map((c) =>
    [
      c.name,
      c.phone,
      c.email,
      c.orders,
      c.spent.toFixed(2),
      c.firstOrder ? ttDay(c.firstOrder) : "",
      c.lastOrder ? ttDay(c.lastOrder) : "",
      c.segments.filter((s) => s !== "all").join(" "),
      c.optIn ? "yes" : c.optIn === false ? "no" : "",
      c.notes.join(" | "),
    ]
      .map(csvCell)
      .join(","),
  );
  return [head.join(","), ...rows].join("\r\n");
}
