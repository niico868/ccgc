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
};

export const DEFAULT_ORDER_BANNER: OrderBanner = {
  enabled: true,
  close_date: "2026-12-18",
  message: "Holiday orders close off on {date}. Get yours in early!",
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

/** Whole days from today (Trinidad) to the close date; 0 = closes today, negative = passed. */
export function daysUntil(iso: string, now: Date = new Date()): number {
  const a = Date.parse(`${ttTodayISO(now)}T00:00:00Z`);
  const b = Date.parse(`${iso}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function bannerText(b: OrderBanner): string {
  const date = formatCloseDate(b.close_date);
  return b.message.includes("{date}") ? b.message.replaceAll("{date}", date) : `${b.message} (${date})`;
}

export function countdownLabel(days: number): string {
  if (days <= 0) return "Last day today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

/** Shown when switched on and the close date is today or later. */
export function isBannerVisible(b: OrderBanner, now: Date = new Date()): boolean {
  return b.enabled && daysUntil(b.close_date, now) >= 0;
}
