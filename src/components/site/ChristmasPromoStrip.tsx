import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Gift } from "lucide-react";
import { CHRISTMAS_LUNCH_PRICE } from "@/lib/menu-data";
import { openChristmasLunches } from "@/lib/christmas-lunch";
import { CHRISTMAS } from "@/lib/site-facts";
import { ttParts } from "@/lib/fulfillment";

/** Slim Christmas bar at the top of the home page. Shows until the last Christmas order day passes. */
export function ChristmasPromoStrip() {
  const [state, setState] = useState<{ lunches: boolean; treats: boolean } | null>(null);
  useEffect(() => {
    const p = ttParts();
    const today = `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
    setState({ lunches: openChristmasLunches().length > 0, treats: today <= CHRISTMAS.orderCutoff });
  }, []);
  // Before hydration show the full strip, so the server page has it too.
  const { lunches, treats } = state ?? { lunches: true, treats: true };
  if (!lunches && !treats) return null;

  return (
    <div className="relative z-10 border-b border-[#C9A23A]/40 bg-[linear-gradient(90deg,#1F5A35,#2A6B40_50%,#1F5A35)] text-cream">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-x-2 gap-y-1 px-3 py-2 sm:gap-x-4 sm:px-4 text-[13px] sm:text-sm">
        <Gift className="hidden h-4 w-4 shrink-0 text-[#F2C94C] sm:block" aria-hidden="true" />
        <p className="min-w-0 truncate sm:hidden">
          <span className="font-semibold text-[#F2C94C]">🎄 Christmas</span>{" "}
          {lunches ? <>lunches 18 &amp; 24 Dec · ${CHRISTMAS_LUNCH_PRICE}</> : <>treats till 23 Dec</>}
        </p>
        <p className="hidden min-w-0 truncate sm:block">
          <span className="font-semibold text-[#F2C94C]">Christmas at Cathy's:</span>{" "}
          {lunches && <>Christmas Lunch Fri 18 · Christmas Eve Lunch Thu 24 · ${CHRISTMAS_LUNCH_PRICE}</>}
          {lunches && treats && <span className="hidden md:inline"> · </span>}
          {treats && <span className="hidden md:inline">rum cake, pastelles, sorrel and more</span>}
        </p>
        <Link
          to="/christmas"
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#C4161C] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white transition hover:brightness-110"
        >
          Order<span className="hidden sm:inline">&nbsp;now</span> <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
