import { useEffect, useState } from "react";
import { ArrowUp, X } from "lucide-react";
import { CHRISTMAS_LUNCH_PRICE } from "@/lib/menu-data";
import { christmasDayLabel, openChristmasLunches } from "@/lib/christmas-lunch";
import { ttParts } from "@/lib/fulfillment";

/**
 * Last call for the Christmas Lunch: shown only on the last day to order (Trinidad time),
 * gone at the 11:59 PM cutoff. The time left is the real time to the cutoff, never a fake timer.
 */
function useLastCall() {
  const [state, setState] = useState<{ date: string; msLeft: number } | null>(null);
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const lunch = openChristmasLunches(now)[0];
      if (!lunch?.date) return setState(null);
      const p = ttParts(now);
      const today = `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
      const dayBefore = new Date(`${lunch.date}T12:00:00Z`);
      dayBefore.setUTCDate(dayBefore.getUTCDate() - 1);
      if (dayBefore.toISOString().slice(0, 10) !== today) return setState(null);
      // Orders close at midnight Trinidad time (UTC-4, no daylight saving).
      const cutoff = new Date(`${lunch.date}T00:00:00-04:00`).getTime();
      setState({ date: lunch.date, msLeft: cutoff - now.getTime() });
    };
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return state && state.msLeft > 0 ? state : null;
}

function timeLeft(ms: number) {
  const h = Math.floor(ms / 3_600_000);
  if (h >= 1) return `About ${h} hour${h === 1 ? "" : "s"} left`;
  return "Less than an hour left";
}

/** True while the element with this id is on screen (true until measured, so nothing flashes in). */
function useOnScreen(id: string, deps: unknown[]) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return visible;
}

/**
 * Homepage: a classy info card that rises in once the hero (and its Order button) has scrolled away,
 * so it never covers the button. Information only.
 */
export function HomeLastCall() {
  const last = useLastCall();
  const [closed, setClosed] = useState(false);
  const heroVisible = useOnScreen("christmas-hero", [!!last]);
  if (!last || closed || heroVisible) return null;
  return (
    <aside
      aria-label="Christmas Lunch last call"
      className="last-call-rise fixed inset-x-3 bottom-[5.25rem] z-40 mx-auto max-w-sm sm:inset-x-auto sm:right-6 sm:bottom-24"
    >
      <div className="last-call-frame relative overflow-hidden rounded-[22px] p-[1.5px] shadow-[0_24px_50px_-18px_rgba(18,61,34,0.65)]">
        <div className="relative rounded-[21px] bg-[linear-gradient(160deg,#1F5A35_0%,#123D22_100%)] px-5 py-4 pr-11 text-cream">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#F2C94C]">
            <span className="last-call-dot relative inline-block h-2 w-2 rounded-full bg-[#E5484D]" aria-hidden="true" />
            Last call
          </div>
          <p className="mt-1.5 text-display text-[1.35rem] leading-tight text-white">
            Christmas Lunch orders close tonight at 11:59 PM
          </p>
          <p className="mt-1 text-sm text-cream/85">
            {timeLeft(last.msLeft)} · ${CHRISTMAS_LUNCH_PRICE} a plate · Pickup {christmasDayLabel(last.date)}, Trincity
          </p>
          <button
            type="button"
            onClick={() => setClosed(true)}
            aria-label="Close"
            className="absolute right-1.5 top-1.5 inline-flex h-11 w-11 items-center justify-center rounded-full text-cream/70 transition hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

/**
 * Christmas page: a slim pill that appears once the lunch card is off screen
 * and takes people back to it with one tap.
 */
export function ChristmasLastCall() {
  const last = useLastCall();
  const lunchVisible = useOnScreen("lunches", [last?.date]);
  if (!last || lunchVisible) return null;
  const go = () => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("lunches")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  return (
    <button
      type="button"
      onClick={go}
      className="last-call-rise last-call-frame fixed inset-x-0 bottom-[5.25rem] z-40 mx-auto w-[min(92vw,26rem)] rounded-full p-[1.5px] text-left shadow-[0_18px_40px_-14px_rgba(165,15,20,0.55)]"
    >
      <span className="flex items-center gap-3 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] py-2.5 pl-4 pr-2.5 text-white">
        <span className="last-call-dot relative inline-block h-2 w-2 shrink-0 rounded-full bg-[#F2C94C]" aria-hidden="true" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-sm font-bold">Christmas Lunch closes tonight, 11:59 PM</span>
          <span className="block text-xs text-white/85">{timeLeft(last.msLeft)} · ${CHRISTMAS_LUNCH_PRICE} a plate</span>
        </span>
        <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-cream px-4 text-sm font-bold text-[#A50F14]">
          Order <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}
