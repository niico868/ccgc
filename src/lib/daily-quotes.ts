/**
 * Daily encouragement for admins on the order dashboard.
 * The quote is picked from the calendar date in Trinidad, so everyone sees
 * the same quote all day and it turns over at midnight local time.
 */

export type DailyQuote = { text: string; source?: string };

// Approved by the owner on 2026-12-08. Number 9 was the favourite, so it shows first.
export const DAILY_QUOTES: DailyQuote[] = [
  { text: "Clean, green and unstoppable. That's you, Cathy!" },
  { text: "I can do all things through Christ who strengthens me.", source: "Philippians 4:13" },
  { text: "What you cook with love, people taste with joy." },
  { text: "Go get them, dearest! Today's orders are lucky to have you." },
  { text: "This is the day that the Lord has made; let us rejoice and be glad in it.", source: "Psalm 118:24" },
  { text: "You didn't just build a business. You built a table where people feel cared for." },
  { text: "Keep giving 150% like you always do. It shows in every plate." },
  { text: "Commit to the Lord whatever you do, and He will establish your plans.", source: "Proverbs 16:3" },
  { text: "Every great kitchen started with one brave cook. Look how far you've come!" },
  { text: "Every order today is someone saying “I trust Cathy.” Go show them why." },
  { text: "Whatever you do, work at it with all your heart, as working for the Lord.", source: "Colossians 3:23" },
  { text: "Your food nourishes bodies, and your heart nourishes everyone around you." },
  { text: "You've done hard things before, and you'll do great things today." },
  { text: "Let us not become weary in doing good, for at the proper time we will reap a harvest if we do not give up.", source: "Galatians 6:9" },
  { text: "Excellence isn't luck. It's what you do every single day. Keep shining." },
  { text: "Small steps, big flavor. Take today one order at a time." },
  { text: "Those who hope in the Lord will renew their strength. They will soar on wings like eagles.", source: "Isaiah 40:31" },
  { text: "Rest when you need to, Cathy. Even the best bread needs time to rise." },
  { text: "Today's goal: feed people well and be proud of yourself. You've got this." },
  { text: "Be strong and courageous… for the Lord your God will be with you wherever you go.", source: "Joshua 1:9" },
  { text: "Progress, not perfection. Every day you show up is a win." },
  { text: "Your work is a blessing that feeds families. Walk in that purpose today." },
  { text: "You are the secret ingredient. Never forget it." },
  { text: "Breathe, pray, and begin. Grace will meet you in the kitchen." },
  { text: "You are blessed to be a blessing. Go share your gift today, dearest!" },
];

/** Pep talk plus one practical business idea, shown when orders are slower than usual. */
export const SLOW_DAY_TIPS: string[] = [
  "You got this, Cathy! Keep pumping that marketing, be the voice that shouts CCGC to the mountains.",
  "Quiet days are planting days. Post today's menu photo on your WhatsApp Status and let the cravings begin.",
  "Slow week? Message three of your regulars with this week's menu. A personal hello brings people back.",
  "You've built something special. Ask a happy customer for a review today; their words sell better than any ad.",
  "The harvest is coming! Share a quick video of you prepping. People love seeing the hands behind the food.",
  "No stress, dearest. Try a small “order by Friday” special to give people a reason to act now.",
  "Every great chef has quiet days. Use this one to post a juice or salad close-up on Instagram and Facebook.",
  "Keep the faith and keep the kitchen warm. Remind your office, gym and church groups that orders are open.",
  "You got this! Put the website link in your WhatsApp profile and on every post, so ordering is one tap away.",
  "Slow today, sold out tomorrow. Ask a nearby office or gym about a weekly healthy lunch drop.",
];

// Day 0 of the rotation. 2026-12-08 shows DAILY_QUOTES[0].
const ROTATION_START = Date.UTC(2026, 11, 8);
const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar date (YYYY-MM-DD) in Trinidad for the given moment. */
export function trinidadDateISO(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Port_of_Spain",
    year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

function dayIndex(dateISO: string): number {
  const [y, m, d] = dateISO.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - ROTATION_START) / DAY_MS);
}

function pick<T>(list: T[], index: number): T {
  return list[((index % list.length) + list.length) % list.length];
}

export function quoteForDate(dateISO: string): DailyQuote {
  return pick(DAILY_QUOTES, dayIndex(dateISO));
}

export function slowDayTipForDate(dateISO: string): string {
  return pick(SLOW_DAY_TIPS, dayIndex(dateISO));
}

/**
 * Orders feel slow when the last 7 days are well below the usual week
 * (the weekly average of the 28 days before that), or nothing came in for 2 days.
 * With no earlier history it never calls a day slow.
 */
export function isSlowPeriod(counts: { last2Days: number; last7Days: number; previous28Days: number }): boolean {
  if (counts.previous28Days === 0) return false;
  const usualWeek = counts.previous28Days / 4;
  return counts.last2Days === 0 || counts.last7Days < usualWeek * 0.7;
}
