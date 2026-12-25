import { ttTodayISO } from "./order-banner";

/** Christmas decorations, stored in /public/holiday. */
export const HOLIDAY = {
  /** Garland drawn by scripts/build-garlands.mjs. Its ends meet, so it repeats. */
  garland: "/holiday/garland/tile.svg",
  /** Round wreath on a transparent background. */
  wreath: "/holiday/wreath.webp",
};

/** Last day the decorations are up across the site (Trinidad time). They come down by themselves after it. */
export const DECOR_UNTIL = "2027-01-06";

export const decorUp = (now = new Date()) => ttTodayISO(now) <= DECOR_UNTIL;
