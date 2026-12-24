import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Flame } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { dishPath, fmt, SALADS, JUICES, type MenuItem } from "@/lib/menu-data";
import { photoSrcSet } from "@/lib/utils";
import { LightString } from "./HolidayDecor";
import { FavoriteButton } from "./FavoriteButton";

/**
 * Home page offer: the most ordered item over the last 7 days that is on this
 * week's menu. Before any orders are in (or if the database is unreachable)
 * it falls back to the first meal on this week's rotation.
 */
export function FeaturedThisWeek({ meals }: { meals: MenuItem[] }) {
  const available = useMemo(() => [...meals, ...SALADS, ...JUICES], [meals]);
  const [top, setTop] = useState<{ id: string; qty: number } | null>(null);

  useEffect(() => {
    let live = true;
    void Promise.resolve(supabase.rpc("top_items_this_week")).then(({ data, error }) => {
      if (!live || error || !data) return;
      const hit = data.find((r) => available.some((i) => i.id === r.product_id));
      if (hit) setTop({ id: hit.product_id, qty: Number(hit.quantity) });
    }).catch(() => {});
    return () => { live = false; };
  }, [available]);

  const item = (top && available.find((i) => i.id === top.id)) || meals[0] || SALADS[0];
  const isTop = !!top && top.id === item.id;
  const browse = item.category === "salad" ? "/salads" : item.category === "juice" ? "/juices" : "/meals";
  const price = item.sizes?.[0]?.price ?? item.price;

  return (
    <div className="reveal group relative mx-auto grid max-w-5xl overflow-hidden rounded-[28px] border border-leaf-deep/15 bg-white shadow-[0_24px_60px_-20px_rgba(31,90,53,0.35)] md:grid-cols-[1.1fr_1fr]">
      <LightString className="absolute inset-x-0 top-0 z-[5]" />
      <div className="img-zoom relative aspect-[16/11] md:aspect-auto md:min-h-[22rem]">
        <img src={item.image} srcSet={photoSrcSet(item.image)} sizes="(min-width: 768px) 520px, 100vw" alt={item.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(20,50,30,0.45)_100%)]" />
        <span className="absolute left-4 top-10 inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#E76F51,#D84A2B)] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-white shadow-lg">
          <Flame className="h-3.5 w-3.5" /> {isTop ? "Most ordered this week" : "Featured this week"}
        </span>
        <FavoriteButton itemId={item.id} name={item.name} className="absolute right-4 top-10" />
      </div>
      <div className="flex flex-col justify-center gap-4 p-7 lg:p-10">
        <div className="text-xs font-bold uppercase tracking-[0.22em] text-leaf-deep">This week's offer</div>
        <h2 className="text-display text-3xl leading-tight text-leaf-deep lg:text-4xl">{item.name}</h2>
        <p className="text-sm leading-relaxed text-foreground/80 lg:text-base">{item.description}</p>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-2xl font-bold text-leaf-deep">{fmt(price)}</span>
          {isTop && top.qty > 0 && <span className="rounded-full bg-leaf-deep/10 px-3 py-1 font-semibold text-leaf-deep">{top.qty} ordered in the last 7 days</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-3">
          <Link to={dishPath(item)} className="btn-glow inline-flex h-12 items-center gap-2 rounded-full bg-leaf-deep px-7 text-sm font-semibold text-white">
            Order this <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to={browse} className="btn-glow btn-glow-light inline-flex h-12 items-center rounded-full border border-leaf-deep/25 bg-white px-6 text-sm font-semibold text-leaf-deep">
            See the full menu
          </Link>
        </div>
      </div>
    </div>
  );
}
