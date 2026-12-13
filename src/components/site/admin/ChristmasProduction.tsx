import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Gift, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { CHRISTMAS_LUNCHES } from "@/lib/menu-data";
import { christmasDayLabel } from "@/lib/christmas-lunch";
import { christmasProduction, type ProductionOrder } from "@/lib/christmas-production";

const REFRESH_MS = 60_000;

/** Admin > Christmas: how many lunches to make, by protein, for 18 Dec, 24 Dec and both. */
export function ChristmasProduction() {
  const [orders, setOrders] = useState<ProductionOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updated, setUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("orders")
      .select("id,order_ref,customer_name,required_fulfillment_date,simple_status,fulfillment,items")
      .in("required_fulfillment_date", CHRISTMAS_LUNCHES.map((l) => l.date!))
      .limit(2000);
    setLoading(false);
    if (error) { toast.error("Could not load Christmas orders."); return; }
    setOrders((data ?? []) as ProductionOrder[]);
    setUpdated(new Date());
  }, []);

  // New orders show up by themselves: refresh every minute while this tab is open.
  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  const { days, combined } = useMemo(() => christmasProduction(orders), [orders]);

  const Card = ({ title, sub, byProtein, total, count, strong }: { title: string; sub: string; byProtein: Record<string, number>; total: number; count: number; strong?: boolean }) => (
    <section className={`rounded-2xl border-2 bg-white p-5 shadow-sm ${strong ? "border-coral/60" : "border-leaf-deep/30"}`}>
      <h2 className="text-display text-2xl text-leaf-deep">{title}</h2>
      <p className="text-sm text-brown">{sub}</p>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-5xl font-black text-leaf-deep">{total}</span>
        <span className="text-base text-brown">lunches · {count} order{count === 1 ? "" : "s"}</span>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {Object.entries(byProtein).filter(([p, n]) => p !== "Not chosen" || n > 0).map(([p, n]) => (
          <li key={p} className="flex items-center justify-between rounded-xl bg-cream px-4 py-3">
            <span className="text-base font-semibold text-leaf-deep">{p}</span>
            <span className="text-2xl font-bold text-leaf-deep">{n}</span>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-display text-3xl text-leaf-deep"><Gift className="h-7 w-7 text-coral" /> Christmas lunches</h1>
          <p className="mt-1 text-base text-brown">
            What to make, by protein. Cancelled orders are left out. Updates every minute{updated ? `, last at ${updated.toLocaleTimeString("en-TT", { hour: "numeric", minute: "2-digit" })}` : ""}.
          </p>
        </div>
        <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border-2 border-border bg-white px-4 py-2 text-base font-semibold text-leaf-deep hover:bg-secondary">
          <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {days.map((d) => (
          <Card key={d.date} title={d.name} sub={christmasDayLabel(d.date)} byProtein={d.byProtein} total={d.total} count={d.orders} />
        ))}
        <Card strong title="Both days" sub="Combined Christmas totals" byProtein={combined.byProtein} total={combined.total} count={combined.orders} />
      </div>
      <p className="text-sm text-brown">The orders themselves are in the Orders and ALL tabs (24 December is a Thursday, so it has no day tab).</p>
    </div>
  );
}
