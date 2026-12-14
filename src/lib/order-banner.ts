/**
 * Homepage "orders close" banner.
 *
 * The live values come from the site_settings table (key "order_banner"), which
 * admins edit in Admin > Settings. DEFAULT_ORDER_BANNER is the fallback used
 * before that table exists or if it can't be read: change it here to edit the
 * banner in code.
 */
export type OrderBanner = {
  enabled: boolean;
  /** YYYY-MM-DD, Trinidad calendar day orders close. */
  close_date: string;
  /** Use {date} where the formatted date should appear. */
  message: string;
  /** Optional YYYY-MM-DD: after the close date the banner stays up, showing closed_message, until this day. */
  reopen_date?: string;
  /** Shown between the close date and reopen_date. {date} = close date with weekday, {day} = close date without it, {reopen} = first order day back. */
  closed_message?: string;
};

export const DEFAULT_ORDER_BANNER: OrderBanner = {
  enabled: true,
  close_date: "2026-12-11",
  message: "Salad and meal orders close off on {date}. Get yours in early!",
  reopen_date: "2027-01-03",
  closed_message: "Salad and meal orders are currently closed since {day}. Order now for {reopen}.",
};

const TT_TZ = "America/Port_of_Spain";

export function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
}

/** Clean up whatever came from the database, falling back to the default. */
export function normalizeBanner(raw: unknown): OrderBanner {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    enabled: typeof r.enabled === "boolean" ? r.enabled : DEFAULT_ORDER_BANNER.enabled,
    close_date: isIsoDate(r.close_date) ? r.close_date : DEFAULT_ORDER_BANNER.close_date,
    message: typeof r.message === "string" && r.message.trim() ? r.message.trim() : DEFAULT_ORDER_BANNER.message,
    reopen_date: isIsoDate(r.reopen_date) ? r.reopen_date : undefined,
    closed_message: typeof r.closed_message === "string" && r.closed_message.trim() ? r.closed_message.trim() : DEFAULT_ORDER_BANNER.closed_message,
  };
}

export function ttTodayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TT_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** "Friday, December 19" */
export function formatCloseDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
}

/** "December 11": the close date without the weekday. */
export function formatCloseDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric" });
}

/** Whole days from today (Trinidad) to the close date; 0 = closes today, negative = passed. */
export function daysUntil(iso: string, now: Date = new Date()): number {
  const a = Date.parse(`${ttTodayISO(now)}T00:00:00Z`);
  const b = Date.parse(`${iso}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** First Mon/Wed/Fri on or after the reopen date: "Monday, January 4". */
export function firstOrderDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  while (![1, 3, 5].includes(day.getUTCDay())) day.setUTCDate(day.getUTCDate() + 1);
  return formatCloseDate(day.toISOString().slice(0, 10));
}

/** After the close date, before reopen_date. */
export function isBannerClosed(b: OrderBanner, now: Date = new Date()): boolean {
  return !!b.reopen_date && daysUntil(b.close_date, now) < 0 && daysUntil(b.reopen_date, now) > 0;
}

export function bannerText(b: OrderBanner, now: Date = new Date()): string {
  const date = formatCloseDate(b.close_date);
  if (isBannerClosed(b, now) && b.reopen_date) {
    const msg = b.closed_message ?? DEFAULT_ORDER_BANNER.closed_message!;
    return msg.replaceAll("{date}", date).replaceAll("{day}", formatCloseDay(b.close_date)).replaceAll("{reopen}", firstOrderDay(b.reopen_date));
  }
  return b.message.includes("{date}") ? b.message.replaceAll("{date}", date) : `${b.message} (${date})`;
}

export function countdownLabel(days: number): string {
  if (days <= 0) return "Last day today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

/** Shown when switched on and the close date is today or later, or while closed before reopen_date. */
export function isBannerVisible(b: OrderBanner, now: Date = new Date()): boolean {
  return b.enabled && (daysUntil(b.close_date, now) >= 0 || isBannerClosed(b, now));
}
