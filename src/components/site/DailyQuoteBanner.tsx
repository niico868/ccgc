import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isSlowPeriod, quoteForDate, slowDayTipForDate, trinidadDateISO } from "@/lib/daily-quotes";

const DAY_MS = 24 * 60 * 60 * 1000;

async function countOrders(from: Date, to: Date): Promise<number> {
  const { count, error } = await supabase.from("orders")
    .select("id", { count: "exact", head: true })
    .gte("created_at", from.toISOString())
    .lt("created_at", to.toISOString());
  if (error) throw error;
  return count ?? 0;
}

/** Cursive quote of the day above the orders. Rendered only inside the admin-only dashboard. */
export function DailyQuoteBanner() {
  const [today, setToday] = useState(() => trinidadDateISO(new Date()));
  const [slow, setSlow] = useState(false);

  // Turn the page at midnight if the dashboard stays open.
  useEffect(() => {
    const id = setInterval(() => setToday(trinidadDateISO(new Date())), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const now = new Date();
    const ago = (days: number) => new Date(now.getTime() - days * DAY_MS);
    Promise.all([countOrders(ago(2), now), countOrders(ago(7), now), countOrders(ago(35), ago(7))])
      .then(([last2Days, last7Days, previous28Days]) => {
        if (!cancelled) setSlow(isSlowPeriod({ last2Days, last7Days, previous28Days }));
      })
      .catch(() => { /* the quote still shows without the slow-day tip */ });
    return () => { cancelled = true; };
  }, [today]);

  const quote = quoteForDate(today);

  return (
    <section
      aria-label="Today's encouragement"
      className="mb-6 overflow-hidden rounded-2xl border-2 border-leaf-soft/40 bg-gradient-to-br from-white via-cream/60 to-leaf-soft/20 px-5 py-5 text-center shadow-sm sm:px-8"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brown/80">Today's note for you</p>
      <blockquote className="mt-2">
        <p className="font-script text-3xl leading-snug text-leaf-deep sm:text-4xl">{quote.text}</p>
        {quote.source && <footer className="mt-2 text-sm font-medium text-brown">{quote.source}</footer>}
      </blockquote>
      {slow && (
        <p className="mx-auto mt-4 max-w-2xl rounded-xl bg-white/80 px-4 py-3 text-base text-leaf-deep">
          <span aria-hidden="true">🌱 </span>{slowDayTipForDate(today)}
        </p>
      )}
    </section>
  );
}
