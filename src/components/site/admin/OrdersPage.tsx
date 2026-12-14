import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadCsv, ordersToCsv } from "@/lib/orders-csv";
import { ttDay } from "@/lib/business-stats";
import { BulkBar } from "./BulkBar";
import { OrderDetail, dateOnlyLabel } from "./OrderDetail";
import {
  STATUS_LABEL,
  christmasLabels,
  orderActions,
  reportOutcome,
  useAllOrders,
  type AdminOrder,
} from "./orders-data";

type Filters = {
  search: string;
  status: "all" | "pending" | "done" | "cancelled";
  paid: "all" | "paid" | "unpaid";
  type: "all" | "Pickup" | "Delivery";
  from: string;
  to: string;
};
const NO_FILTERS: Filters = {
  search: "",
  status: "all",
  paid: "all",
  type: "all",
  from: "",
  to: "",
};
const PAGE = 50;

const money = (n: number | string) =>
  `$${Number(n || 0).toLocaleString("en-TT", { maximumFractionDigits: 0 })}`;

export function matchesFilters(o: AdminOrder, f: Filters): boolean {
  if (f.status !== "all" && o.simple_status !== f.status) return false;
  if (f.paid === "paid" && !o.payment_received) return false;
  if (f.paid === "unpaid" && o.payment_received) return false;
  if (f.type !== "all" && o.fulfillment !== f.type) return false;
  const day = o.required_fulfillment_date ?? ttDay(o.created_at);
  if (f.from && day < f.from) return false;
  if (f.to && day > f.to) return false;
  const s = f.search.trim().toLowerCase();
  if (
    s &&
    !`${o.order_ref} ${o.customer_name ?? ""} ${o.phone ?? ""} ${o.email ?? ""}`
      .toLowerCase()
      .includes(s)
  )
    return false;
  return true;
}

/** Every order in one searchable, filterable table, with full details and bulk actions. */
export function OrdersPage({ onOpenProfile }: { onOpenProfile: (orderId: string) => void }) {
  const { orders, itemsByOrder, loading, reload } = useAllOrders();
  const [f, setF] = useState<Filters>(NO_FILTERS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => orders.filter((o) => matchesFilters(o, f)), [orders, f]);
  const shown = filtered.slice(0, limit);
  const picked = orders.filter((o) => selected.has(o.id));
  const total = filtered
    .filter((o) => o.simple_status !== "cancelled")
    .reduce((t, o) => t + Number(o.total), 0);
  const allShownPicked = shown.length > 0 && shown.every((o) => selected.has(o.id));

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setLimit(PAGE);
  };
  const toggle = (id: string) =>
    setSelected((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const toggleShown = () =>
    setSelected((p) => {
      const n = new Set(p);
      shown.forEach((o) => (allShownPicked ? n.delete(o.id) : n.add(o.id)));
      return n;
    });

  const bulk = async (run: () => ReturnType<typeof orderActions.markDone>, done: string) => {
    setBusy(true);
    const r = await run();
    setBusy(false);
    reportOutcome(r, picked.length, done);
    setSelected(new Set());
    await reload();
  };
  const ids = picked.map((o) => o.id);
  const download = () => {
    const list = picked.length ? picked : filtered;
    if (!list.length) return toast.error("No orders to download.");
    downloadCsv(
      `ccgc-orders-${ttDay(new Date())}.csv`,
      ordersToCsv(list as never, itemsByOrder as never),
    );
  };

  if (loading)
    return (
      <p role="status" className="py-10 text-center text-lg text-brown">
        Loading orders…
      </p>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display text-3xl text-leaf-deep">Orders</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={download}>
            <Download /> Download {picked.length ? `${picked.length} selected` : "these"}
          </Button>
          <Button variant="outline" onClick={() => void reload()}>
            <RefreshCw /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid gap-2 rounded-2xl border-2 border-border bg-white p-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brown" />
          <input
            value={f.search}
            onChange={(e) => set("search", e.target.value)}
            placeholder="Name, order #, number or email"
            aria-label="Search orders"
            className="w-full rounded-lg border-2 border-border py-2 pl-9 pr-2 text-sm"
          />
        </label>
        <Select
          label="Status"
          value={f.status}
          onChange={(v) => set("status", v as Filters["status"])}
          options={[
            ["all", "Any status"],
            ["pending", "Pending"],
            ["done", "Done"],
            ["cancelled", "Cancelled"],
          ]}
        />
        <Select
          label="Payment"
          value={f.paid}
          onChange={(v) => set("paid", v as Filters["paid"])}
          options={[
            ["all", "Paid or not"],
            ["paid", "Paid"],
            ["unpaid", "Not paid"],
          ]}
        />
        <Select
          label="Type"
          value={f.type}
          onChange={(v) => set("type", v as Filters["type"])}
          options={[
            ["all", "Pickup or delivery"],
            ["Pickup", "Pickup"],
            ["Delivery", "Delivery"],
          ]}
        />
        <div className="flex items-center gap-2 text-sm sm:col-span-2">
          <span className="whitespace-nowrap font-semibold text-brown">Orders for</span>
          <input
            type="date"
            value={f.from}
            onChange={(e) => set("from", e.target.value)}
            aria-label="For date from"
            className="w-full min-w-0 rounded-lg border-2 border-border px-2 py-1.5"
          />
          <span className="text-brown">to</span>
          <input
            type="date"
            value={f.to}
            onChange={(e) => set("to", e.target.value)}
            aria-label="For date to"
            className="w-full min-w-0 rounded-lg border-2 border-border px-2 py-1.5"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm text-brown">
        <span>
          <b className="text-leaf-deep">{filtered.length}</b> orders ·{" "}
          <b className="text-leaf-deep">{money(total)}</b> (not counting cancelled)
        </span>
        {JSON.stringify(f) !== JSON.stringify(NO_FILTERS) && (
          <button onClick={() => setF(NO_FILTERS)} className="font-semibold text-coral underline">
            Clear filters
          </button>
        )}
      </div>

      <BulkBar
        count={picked.length}
        noun="order"
        busy={busy}
        onClear={() => setSelected(new Set())}
        actions={[
          {
            label: "Mark done",
            icon: <CheckSquare />,
            onRun: () => bulk(() => orderActions.markDone(ids), "marked done"),
          },
          {
            label: "Mark paid",
            icon: <Wallet />,
            onRun: () => bulk(() => orderActions.markPaid(picked), "marked paid"),
          },
          {
            label: "Mark not paid",
            icon: <Wallet />,
            onRun: () => bulk(() => orderActions.markUnpaid(ids), "marked not paid"),
          },
          {
            label: "Back to pending",
            icon: <RotateCcw />,
            onRun: () => bulk(() => orderActions.markPending(ids), "moved back to pending"),
          },
          {
            label: "Cancel",
            icon: <XCircle />,
            onRun: () => bulk(() => orderActions.cancel(ids), "cancelled"),
            danger: `Cancel ${picked.length} order${picked.length === 1 ? "" : "s"}?`,
          },
          {
            label: "Delete",
            icon: <Trash2 />,
            onRun: () => bulk(() => orderActions.remove(ids), "deleted"),
            danger: `Delete ${picked.length} order${picked.length === 1 ? "" : "s"} for good? This can't be undone. Cancel keeps a record instead.`,
          },
        ]}
      />

      <div className="overflow-x-auto rounded-2xl border-2 border-border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary/40 text-brown">
            <tr>
              <th className="p-3">
                <input
                  type="checkbox"
                  checked={allShownPicked}
                  onChange={toggleShown}
                  aria-label="Select all shown"
                  className="h-4 w-4 accent-[var(--leaf-deep)]"
                />
              </th>
              <th className="py-3 pr-3">Order</th>
              <th className="pr-3">Customer</th>
              <th className="pr-3">For</th>
              <th className="pr-3">Items</th>
              <th className="pr-3 text-right">Total</th>
              <th className="pr-3">Paid</th>
              <th className="pr-3">Status</th>
              <th className="pr-3" aria-label="Details" />
            </tr>
          </thead>
          <tbody>
            {shown.map((o) => {
              const items = itemsByOrder[o.id] ?? [];
              const count = items.reduce((n, i) => n + Number(i.quantity), 0);
              const xmas = christmasLabels(items);
              const isOpen = open === o.id;
              return (
                <OrderRow
                  key={o.id}
                  order={o}
                  count={count}
                  xmas={xmas}
                  picked={selected.has(o.id)}
                  onPick={() => toggle(o.id)}
                  isOpen={isOpen}
                  onToggle={() => setOpen(isOpen ? null : o.id)}
                  onOpenProfile={() => onOpenProfile(o.id)}
                >
                  {isOpen && (
                    <OrderDetail
                      order={o}
                      items={items}
                      onOpenProfile={() => onOpenProfile(o.id)}
                    />
                  )}
                </OrderRow>
              );
            })}
            {shown.length === 0 && (
              <tr>
                <td colSpan={9} className="p-6 text-center text-brown">
                  No orders match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {filtered.length > limit && (
        <div className="text-center">
          <Button variant="outline" onClick={() => setLimit((l) => l + PAGE)}>
            Show more ({filtered.length - limit} left)
          </Button>
        </div>
      )}
    </div>
  );
}

function OrderRow({
  order: o,
  count,
  xmas,
  picked,
  onPick,
  isOpen,
  onToggle,
  onOpenProfile,
  children,
}: {
  order: AdminOrder;
  count: number;
  xmas: ("lunch" | "treats")[];
  picked: boolean;
  onPick: () => void;
  isOpen: boolean;
  onToggle: () => void;
  onOpenProfile: () => void;
  children: React.ReactNode;
}) {
  const statusTone =
    o.simple_status === "done"
      ? "bg-leaf-soft/20 text-leaf-deep"
      : o.simple_status === "cancelled"
        ? "bg-border text-brown"
        : "bg-amber-100 text-amber-900";
  return (
    <>
      <tr
        className={`border-t border-border/60 ${picked ? "bg-leaf-soft/10" : ""} ${o.simple_status === "cancelled" ? "opacity-60" : ""}`}
      >
        <td className="p-3 align-top">
          <input
            type="checkbox"
            checked={picked}
            onChange={onPick}
            aria-label={`Select ${o.order_ref}`}
            className="h-4 w-4 accent-[var(--leaf-deep)]"
          />
        </td>
        <td className="py-3 pr-3 align-top whitespace-nowrap">
          <button
            onClick={onToggle}
            className="font-bold text-leaf-deep underline decoration-leaf-soft underline-offset-4"
          >
            {o.order_ref}
          </button>
          <div className="text-xs text-brown">
            {new Date(o.created_at).toLocaleDateString("en-TT", {
              timeZone: "America/Port_of_Spain",
              day: "numeric",
              month: "short",
            })}
          </div>
        </td>
        <td className="pr-3 align-top">
          <button
            onClick={onOpenProfile}
            className="text-left font-semibold text-leaf-deep hover:underline"
          >
            {o.customer_name || "Customer"}
          </button>
          <div className="text-xs text-brown">{o.phone}</div>
          {xmas.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {xmas.includes("lunch") && <span className="rounded-full bg-[#A50F14] px-2 py-0.5 text-[11px] font-bold text-white">🎄 Christmas Lunch</span>}
              {xmas.includes("treats") && <span className="rounded-full bg-[#F2C94C] px-2 py-0.5 text-[11px] font-bold text-[#1B1712]">🎁 Christmas treats</span>}
            </div>
          )}
        </td>
        <td className="pr-3 align-top whitespace-nowrap">
          {dateOnlyLabel(o.required_fulfillment_date)}
          <div className="text-xs text-brown">{o.fulfillment}</div>
        </td>
        <td className="pr-3 align-top">
          {count || "—"}
          {o.allergy_info?.trim() && (
            <span
              title={o.allergy_info}
              className="ml-1 rounded bg-coral/15 px-1 text-xs font-bold text-coral"
            >
              allergy
            </span>
          )}
        </td>
        <td className="pr-3 text-right align-top whitespace-nowrap font-semibold">
          {money(o.total)}
        </td>
        <td
          className={`pr-3 align-top font-semibold ${o.payment_received ? "text-leaf-deep" : "text-coral"}`}
        >
          {o.payment_received ? "Paid" : "No"}
        </td>
        <td className="pr-3 align-top">
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${statusTone}`}>
            {STATUS_LABEL[o.simple_status] ?? o.simple_status}
          </span>
        </td>
        <td className="pr-3 align-top">
          <button
            onClick={onToggle}
            aria-expanded={isOpen}
            aria-label={isOpen ? "Hide details" : "Show details"}
            className="rounded p-1 text-leaf-deep hover:bg-secondary"
          >
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </td>
      </tr>
      {isOpen && (
        <tr className="bg-cream/40">
          <td colSpan={9} className="px-4 pb-4">
            {children}
          </td>
        </tr>
      )}
    </>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border-2 border-border bg-white px-2 py-2 text-sm text-leaf-deep"
    >
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}
