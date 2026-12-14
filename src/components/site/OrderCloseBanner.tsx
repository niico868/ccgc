import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bannerText, countdownLabel, daysUntil, DEFAULT_ORDER_BANNER, isBannerClosed, isBannerVisible, normalizeBanner, type OrderBanner } from "@/lib/order-banner";

/** Loads the banner settings admins edit in Admin > Settings (falls back to DEFAULT_ORDER_BANNER). */
export function useOrderBanner() {
  const [banner, setBanner] = useState<OrderBanner | null>(null);
  useEffect(() => {
    let live = true;
    void Promise.resolve(supabase.from("site_settings").select("value").eq("key", "order_banner").maybeSingle())
      .then(({ data, error }) => { if (live) setBanner(error || !data ? DEFAULT_ORDER_BANNER : normalizeBanner(data.value)); })
      .catch(() => { if (live) setBanner(DEFAULT_ORDER_BANNER); });
    return () => { live = false; };
  }, []);
  return banner;
}

export function OrderCloseBanner() {
  const banner = useOrderBanner();
  if (!banner || !isBannerVisible(banner)) return null;
  const days = daysUntil(banner.close_date);
  const closed = isBannerClosed(banner);
  return (
    <section aria-label="Order deadline" className="banner-in relative overflow-hidden border-b border-[#D84A2B]/20 bg-[linear-gradient(100deg,#FFF4E8_0%,#FFE9D6_55%,#FCE3C2_100%)]">
      <div className="pointer-events-none absolute -left-10 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(231,111,81,0.22),transparent_70%)]" />
      <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-2.5 px-4 py-3 lg:px-8 lg:py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#E76F51,#D84A2B)] text-white shadow-[0_8px_20px_-6px_rgba(216,74,43,0.6)] lg:h-11 lg:w-11">
            <CalendarClock className="h-4 w-4 lg:h-5 lg:w-5" />
          </span>
          <p className="text-sm font-semibold leading-snug text-[#7A2E1A] sm:text-base lg:text-lg">{bannerText(banner)}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center rounded-full border border-[#D84A2B]/30 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#B83D22] lg:text-xs">
            {closed ? "Holiday break" : countdownLabel(days)}
          </span>
          <Link to="/salads" className="btn-glow btn-glow-warm inline-flex h-9 items-center gap-2 rounded-full bg-[linear-gradient(135deg,#E76F51,#D84A2B)] px-4 text-sm font-semibold text-white lg:h-10 lg:px-5">
            {closed ? "Order ahead" : "Order now"} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
