import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Customer, StatsOrder } from "@/lib/business-stats";

type ItemRow = {
  order_id: string;
  product_name: string;
  quantity: number;
  line_total: number | string;
};
type OldOrder = { order_ref: string; total: number | string; placed_at: string };

// customer_contact_old_orders comes from customer-contacts-double-count-fix.sql and is not in the generated types.
const db = supabase as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const money = (n: number) => `$${n.toLocaleString("en-TT", { maximumFractionDigits: 0 })}`;
const day = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-TT", {
        timeZone: "America/Port_of_Spain",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
const STATUS: Record<string, string> = { pending: "Pending", done: "Done", cancelled: "Cancelled" };

/** Order history for one customer: this site's orders with their items, plus old-site orders. */
export function CustomerHistory({
  customer,
  orders,
}: {
  customer: Customer;
  orders: StatsOrder[];
}) {
  const mine = useMemo(() => {
    const ids = new Set(customer.orderIds);
    return orders
      .filter((o) => ids.has(o.id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [customer.orderIds, orders]);
  const [items, setItems] = useState<Record<string, ItemRow[]>>({});
  const [oldOrders, setOldOrders] = useState<OldOrder[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const grouped: Record<string, ItemRow[]> = {};
        const ids = mine.map((o) => o.id);
        for (let start = 0; start < ids.length; start += 100) {
          const { data } = await supabase
            .from("order_items")
            .select("order_id,product_name,quantity,line_total")
            .in("order_id", ids.slice(start, start + 100));
          ((data ?? []) as unknown as ItemRow[]).forEach((r) =>
            (grouped[r.order_id] ||= []).push(r),
          );
        }
        let old: OldOrder[] | null = null;
        if (customer.importKeys.length) {
          const { data, error } = await db
            .from("customer_contact_old_orders")
            .select("order_ref,total,placed_at")
            .in("import_key", customer.importKeys)
            .order("placed_at", { ascending: false });
          old = error ? null : ((data ?? []) as OldOrder[]);
        }
        if (cancelled) return;
        setItems(grouped);
        setOldOrders(old);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mine, customer.importKeys]);

  // Old-site orders that are also in this site's orders are shown once, with this site's details.
  const liveRefs = new Set(mine.map((o) => o.order_ref).filter(Boolean));
  const oldOnly = (oldOrders ?? []).filter((o) => !liveRefs.has(o.order_ref));

  const favourites = useMemo(() => {
    const m = new Map<string, number>();
    Object.values(items)
      .flat()
      .forEach((i) => m.set(i.product_name, (m.get(i.product_name) ?? 0) + Number(i.quantity)));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [items]);

  const average = customer.orders ? customer.spent / customer.orders : 0;

  return (
    <div className="mt-4 space-y-4 border-t border-border/60 pt-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <Fact label="First order" value={day(customer.firstOrder)} />
        <Fact label="Last order" value={day(customer.lastOrder)} />
        <Fact label="Average order" value={average ? money(average) : "—"} />
        <Fact
          label="Usually orders"
          value={favourites.length ? favourites.map(([n, q]) => `${n} (${q})`).join(", ") : "—"}
        />
      </div>

      {loading ? (
        <p role="status" className="text-sm text-brown">
          Loading order history…
        </p>
      ) : (
        <>
          {mine.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-brown">
                  <tr>
                    <th className="py-2 pr-3">Placed</th>
                    <th className="pr-3">Order</th>
                    <th className="pr-3">Items</th>
                    <th className="pr-3">Status</th>
                    <th className="pr-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((o) => (
                    <tr
                      key={o.id}
                      className={`border-t border-border/60 align-top ${o.simple_status === "cancelled" ? "opacity-60" : ""}`}
                    >
                      <td className="py-2 pr-3 whitespace-nowrap">{day(o.created_at)}</td>
                      <td className="pr-3 whitespace-nowrap font-semibold text-leaf-deep">
                        {o.order_ref ?? "—"}
                      </td>
                      <td className="pr-3">
                        {(items[o.id] ?? [])
                          .map((i) => `${i.quantity} × ${i.product_name}`)
                          .join(", ") || "—"}
                      </td>
                      <td className="pr-3 whitespace-nowrap">
                        {STATUS[o.simple_status] ?? o.simple_status}
                        {o.simple_status !== "cancelled" && !o.payment_received && (
                          <span className="ml-1 text-coral">· unpaid</span>
                        )}
                      </td>
                      <td className="pr-3 text-right whitespace-nowrap">
                        {money(Number(o.total))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {oldOnly.length > 0 && (
            <div>
              <h4 className="text-sm font-bold text-leaf-deep">From the old site</h4>
              <ul className="mt-1 grid gap-1 text-sm text-brown sm:grid-cols-2">
                {oldOnly.map((o) => (
                  <li key={o.order_ref}>
                    {day(o.placed_at)} · {o.order_ref} · {money(Number(o.total))}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {customer.importKeys.length > 0 && oldOrders === null && (
            <p className="text-sm text-brown">
              Old-site orders are counted in the totals. To list them here, run
              customer-contacts-double-count-fix.sql.
            </p>
          )}
          {mine.length === 0 && oldOnly.length === 0 && customer.importKeys.length === 0 && (
            <p className="text-sm text-brown">No orders yet.</p>
          )}
        </>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/40 p-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-brown">{label}</div>
      <div className="text-sm font-semibold text-leaf-deep">{value}</div>
    </div>
  );
}
