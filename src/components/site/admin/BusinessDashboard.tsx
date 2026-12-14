import { useMemo } from "react";
import {
  RefreshCw,
  TrendingUp,
  Users,
  Wallet,
  Clock,
  ShoppingBag,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildCustomers,
  computeSalesStats,
  SEGMENTS,
  type Segment,
  type StatsAttempt,
} from "@/lib/business-stats";
import { useBusinessData, useCustomerContacts } from "./useBusinessData";

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const money = (n: number) =>
  `$${n.toLocaleString("en-TT", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

function shortWeek(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1)).toLocaleDateString("en-TT", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });
}

export function BusinessDashboard({
  attempts,
  onOpenSegment,
}: {
  attempts: StatsAttempt[];
  onOpenSegment: (s: Segment) => void;
}) {
  const { orders, items, loading, reload } = useBusinessData();
  const stats = useMemo(() => computeSalesStats(orders, items), [orders, items]);
  const { extras, consent } = useCustomerContacts();
  const customers = useMemo(
    () => buildCustomers(orders, attempts, new Date(), extras, consent),
    [orders, attempts, extras, consent],
  );

  const buyers = customers.filter((c) => c.orders > 0);
  const repeat = buyers.filter((c) => c.orders >= 2).length;
  const repeatRate = buyers.length ? Math.round((repeat / buyers.length) * 100) : 0;
  const maxWeek = Math.max(1, ...stats.weekly.map((w) => w.revenue));
  const maxDay = Math.max(1, ...stats.byFulfillmentDay.map((d) => d.orders));
  const segCount = (s: Segment) => customers.filter((c) => c.segments.includes(s)).length;

  if (loading)
    return (
      <p role="status" className="py-10 text-center text-lg text-brown">
        Loading your business numbers…
      </p>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display text-3xl text-leaf-deep">Business overview</h1>
        <Button variant="outline" onClick={() => void reload()}>
          <RefreshCw /> Refresh
        </Button>
      </div>
      <p className="text-brown">
        Sales leave out cancelled orders. Dates and weeks follow Trinidad time.
      </p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Money
          label="Today"
          value={stats.today.revenue}
          sub={plural(stats.today.orders, "order")}
        />
        <Money
          label="Last 7 days"
          value={stats.last7.revenue}
          sub={plural(stats.last7.orders, "order")}
        />
        <Money
          label="This month"
          value={stats.thisMonth.revenue}
          sub={plural(stats.thisMonth.orders, "order")}
        />
        <Money
          label="All time"
          value={stats.allTime.revenue}
          sub={plural(stats.allTime.orders, "order")}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Small
          icon={<ShoppingBag className="h-5 w-5" />}
          label="Average order"
          value={money(stats.averageOrder)}
        />
        <Small
          icon={<Clock className="h-5 w-5" />}
          label="Pending orders"
          value={String(stats.pendingOrders)}
        />
        <Small
          icon={<Wallet className="h-5 w-5" />}
          label="Not yet paid"
          value={money(stats.unpaidAmount)}
          sub={plural(stats.unpaidOrders, "order")}
          tone={stats.unpaidOrders ? "warn" : undefined}
        />
        <Small
          icon={<Users className="h-5 w-5" />}
          label="Customers"
          value={String(buyers.length)}
          sub={`${repeatRate}% came back`}
        />
      </div>

      <Card title="Sales by week" icon={<TrendingUp className="h-5 w-5" />}>
        <div
          className="flex h-48 items-end gap-2"
          role="img"
          aria-label="Weekly sales for the last 8 weeks"
        >
          {stats.weekly.map((w) => (
            <div
              key={w.weekStart}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
            >
              <div className="text-xs font-semibold text-leaf-deep">
                {w.revenue ? money(w.revenue) : ""}
              </div>
              <div
                className="w-full rounded-t-md bg-leaf-soft"
                style={{ height: `${Math.max(2, (w.revenue / maxWeek) * 100)}%` }}
                title={`${w.orders} orders`}
              />
              <div className="text-xs text-brown">{shortWeek(w.weekStart)}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Best sellers (last 30 days)">
          {stats.topItems.length === 0 ? (
            <p className="text-brown">No items sold in the last 30 days yet.</p>
          ) : (
            <ol className="space-y-2">
              {stats.topItems.map((it, i) => (
                <li
                  key={it.name}
                  className="flex items-center justify-between gap-3 border-b border-border/60 pb-2 last:border-0"
                >
                  <span className="text-leaf-deep">
                    <span className="mr-2 font-bold text-brown">{i + 1}.</span>
                    {it.name}
                  </span>
                  <span className="whitespace-nowrap text-sm text-brown">
                    {it.quantity} sold · {money(it.revenue)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card title="Busiest delivery days (last 30 days)">
          {stats.byFulfillmentDay.length === 0 ? (
            <p className="text-brown">No delivery days recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.byFulfillmentDay.map((d) => (
                <div key={d.day}>
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-leaf-deep">{d.day}</span>
                    <span className="text-brown">{plural(d.orders, "order")}</span>
                  </div>
                  <div className="mt-1 h-3 rounded-full bg-secondary">
                    <div
                      className="h-3 rounded-full bg-leaf-deep"
                      style={{ width: `${(d.orders / maxDay) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card title="Who to follow up with" icon={<MessageCircle className="h-5 w-5" />}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SEGMENTS.filter(
            (s) =>
              s.id === "new" || s.id === "unfinished" || s.id === "lapsed" || s.id === "regular",
          ).map((s) => (
            <button
              key={s.id}
              onClick={() => onOpenSegment(s.id)}
              className="rounded-xl border-2 border-border bg-white p-4 text-left transition hover:border-leaf-deep hover:bg-secondary"
            >
              <div className="text-3xl font-bold text-leaf-deep">{segCount(s.id)}</div>
              <div className="font-semibold text-leaf-deep">{s.label}</div>
              <div className="mt-1 text-sm text-brown">{s.help}</div>
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Money({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="rounded-2xl border-2 border-leaf-soft/40 bg-white p-5 shadow-sm">
      <div className="text-sm font-semibold uppercase tracking-wider text-brown">{label}</div>
      <div className="mt-1 text-3xl font-bold text-leaf-deep">{money(value)}</div>
      <div className="text-sm text-brown">{sub}</div>
    </div>
  );
}

function Small({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone?: "warn";
}) {
  return (
    <div
      className={`rounded-2xl border-2 bg-white p-4 ${tone === "warn" ? "border-coral/60" : "border-border"}`}
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-brown">
        {icon}
        {label}
      </div>
      <div
        className={`mt-1 text-2xl font-bold ${tone === "warn" ? "text-coral" : "text-leaf-deep"}`}
      >
        {value}
      </div>
      {sub && <div className="text-sm text-brown">{sub}</div>}
    </div>
  );
}

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border-2 border-border bg-white p-5 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-leaf-deep">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}
