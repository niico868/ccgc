import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Mail,
  MessageCircle,
  Phone,
  RotateCcw,
  Save,
  UserX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { buildCustomers, type StatsAttempt } from "@/lib/business-stats";
import { customerPreferences, type Tally } from "@/lib/customer-preferences";
import { customerWaLink } from "@/lib/whatsapp";
import { useBusinessData, useCustomerContacts } from "./useBusinessData";
import { useCustomerProfiles } from "./useCustomerProfiles";
import { STATUS_LABEL, useAllOrders } from "./orders-data";
import { dateOnlyLabel, OrderDetail } from "./OrderDetail";

/** Which customer to show: by their customer key, or by one of their orders. */
export type ProfileTarget = { key: string } | { orderId: string };

type OldOrder = { order_ref: string; total: number | string; placed_at: string };

// customer_contact_old_orders comes from customer-contacts-double-count-fix.sql and is not in the generated types.
const db = supabase as unknown as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

const SOURCE_LABEL: Record<string, string> = {
  account: "Has an account",
  old_site: "Old site customer",
  manual: "Added by you",
};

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

/** One customer's page: contact details, what they like and need, and every order. */
export function CustomerProfile({
  target,
  attempts,
  onBack,
}: {
  target: ProfileTarget;
  attempts: StatsAttempt[];
  onBack: () => void;
}) {
  const { orders: statsOrders, loading: statsLoading } = useBusinessData();
  const { extras, consent } = useCustomerContacts();
  const { orders, itemsByOrder, loading: ordersLoading } = useAllOrders();
  const { profiles, profilesReady, saveProfile, setHidden } = useCustomerProfiles();

  const customer = useMemo(() => {
    const all = buildCustomers(statsOrders, attempts, new Date(), extras, consent);
    return "key" in target
      ? all.find((c) => c.key === target.key)
      : all.find((c) => c.orderIds.includes(target.orderId));
  }, [statsOrders, attempts, extras, consent, target]);

  const mine = useMemo(() => {
    const ids = new Set(customer?.orderIds ?? []);
    return orders
      .filter((o) => ids.has(o.id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [customer, orders]);
  const myItems = useMemo(
    () => mine.flatMap((o) => itemsByOrder[o.id] ?? []),
    [mine, itemsByOrder],
  );
  const prefs = useMemo(() => customerPreferences(mine, myItems), [mine, myItems]);

  const [oldOrders, setOldOrders] = useState<OldOrder[] | null>(null);
  const importKeys = customer?.importKeys.join("|") ?? "";
  useEffect(() => {
    if (!importKeys) return;
    let cancelled = false;
    void (async () => {
      const { data, error } = await db
        .from("customer_contact_old_orders")
        .select("order_ref,total,placed_at")
        .in("import_key", importKeys.split("|"))
        .order("placed_at", { ascending: false });
      if (!cancelled) setOldOrders(error ? null : ((data ?? []) as OldOrder[]));
    })();
    return () => {
      cancelled = true;
    };
  }, [importKeys]);
  const liveRefs = new Set(mine.map((o) => o.order_ref));
  const oldOnly = (oldOrders ?? []).filter((o) => !liveRefs.has(o.order_ref));

  const saved = customer ? profiles[customer.key] : undefined;
  const [form, setForm] = useState({ dietary: "", preferences: "", notes: "" });
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (dirty) return;
    setForm({
      dietary: saved?.dietary ?? "",
      preferences: saved?.preferences ?? "",
      notes: saved?.notes ?? "",
    });
  }, [saved, dirty]);
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  if (statsLoading || ordersLoading)
    return (
      <p role="status" className="py-10 text-center text-lg text-brown">
        Loading customer…
      </p>
    );

  if (!customer)
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        <p className="text-brown">
          We couldn't find this customer. They may have no contact details saved.
        </p>
      </div>
    );

  const c = customer;
  const wa = customerWaLink(
    c.phone,
    `Hi ${c.name.split(" ")[0]}, this is Cathy's Clean Green Classics.`,
  );
  const hidden = !!saved?.hidden;

  const save = async () => {
    setSaving(true);
    const ok = await saveProfile(c.key, {
      name: c.name,
      dietary: form.dietary.trim() || null,
      preferences: form.preferences.trim() || null,
      notes: form.notes.trim() || null,
    });
    setSaving(false);
    if (ok) {
      setDirty(false);
      toast.success(`Saved ${c.name}'s details.`);
    }
  };
  const toggleHidden = async () => {
    setConfirmRemove(false);
    const ok = await setHidden([{ key: c.key, name: c.name }], !hidden);
    if (ok)
      toast.success(
        hidden
          ? `${c.name} is back on your customer list.`
          : `${c.name} is off your customer list. Their orders are kept.`,
      );
  };
  const edit = (k: keyof typeof form, v: string) => {
    setDirty(true);
    setForm((f) => ({ ...f, [k]: v }));
  };

  const average = c.orders ? c.spent / c.orders : 0;
  const usualPlace =
    prefs.usualFulfillment === "Pickup"
      ? `Pickup${prefs.lastPickup ? ` at ${prefs.lastPickup}` : ""}`
      : prefs.usualFulfillment
        ? `Delivery${prefs.lastAddress ? ` to ${prefs.lastAddress}` : ""}`
        : null;
  const fromOrders: [string, Tally[], boolean?][] = [
    ["Allergies & dietary (from orders)", prefs.allergies, true],
    ["Leaves out", prefs.leavesOut, true],
    ["Special requests on items", prefs.itemRequests],
    ["Order notes", prefs.orderNotes],
    ["Drop-off instructions", prefs.dropOff],
    ["Proteins they pick", prefs.proteins],
    ["Sizes they pick", prefs.sizes],
  ];
  const hasFromOrders = fromOrders.some(([, list]) => list.length);

  return (
    <div className="space-y-5">
      <Button variant="outline" onClick={onBack}>
        <ArrowLeft /> Back
      </Button>

      <section className="rounded-2xl border-2 border-leaf-soft/50 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-display text-3xl text-leaf-deep">{c.name}</h1>
            <div className="mt-2 flex flex-wrap gap-2">
              {c.sources
                .filter((x) => x !== "order")
                .map((x) => (
                  <span
                    key={x}
                    className="rounded-full border border-border px-2 py-0.5 text-xs font-semibold text-brown"
                  >
                    {SOURCE_LABEL[x]}
                  </span>
                ))}
              {c.optIn && (
                <span className="rounded-full bg-leaf-soft/20 px-2 py-0.5 text-xs font-semibold text-leaf-deep">
                  Agreed to offers
                </span>
              )}
              {hidden && (
                <span className="rounded-full bg-coral/15 px-2 py-0.5 text-xs font-semibold text-coral">
                  Removed from list
                </span>
              )}
            </div>
            <dl className="mt-3 grid gap-1 text-base text-brown">
              <div>
                <dt className="inline font-semibold text-leaf-deep">WhatsApp: </dt>
                <dd className="inline">{c.phone ?? "No valid number"}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-leaf-deep">Email: </dt>
                <dd className="inline break-all">{c.email ?? "None saved"}</dd>
              </div>
            </dl>
          </div>
          <div className="flex flex-wrap gap-2">
            {wa && (
              <Button asChild>
                <a href={wa} target="_blank" rel="noreferrer">
                  <MessageCircle /> WhatsApp
                </a>
              </Button>
            )}
            {c.phone && (
              <Button variant="outline" asChild>
                <a href={`tel:${c.phone}`}>
                  <Phone /> Call
                </a>
              </Button>
            )}
            {c.email && (
              <Button variant="outline" asChild>
                <a href={`mailto:${c.email}`}>
                  <Mail /> Email
                </a>
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Fact label="Orders" value={String(c.orders)} />
          <Fact label="Spent" value={money(c.spent)} />
          <Fact label="Average order" value={average ? money(average) : "—"} />
          <Fact label="First order" value={day(c.firstOrder)} />
          <Fact label="Last order" value={day(c.lastOrder)} />
          <Fact label="Usually orders for" value={prefs.usualDay ?? "—"} />
        </div>
        {usualPlace && <p className="mt-3 text-sm text-brown">Usually: {usualPlace}</p>}
      </section>

      <section className="rounded-2xl border-2 border-border bg-white p-5">
        <h2 className="text-xl font-bold text-leaf-deep">Needs & preferences</h2>
        <p className="text-sm text-brown">
          Write down what to remember. It stays on this page for next time.
        </p>
        {!profilesReady && (
          <p className="mt-2 rounded-xl border-2 border-coral/50 p-3 text-sm text-brown">
            To save these notes, run <b>customer-profiles-setup.sql</b> in the Supabase SQL Editor
            first.
          </p>
        )}
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {(
            [
              ["dietary", "Allergies & dietary needs", "e.g. no nuts, no pork, diabetic"],
              [
                "preferences",
                "Likes & usual requests",
                "e.g. extra sauce, small portions, beet juice",
              ],
              ["notes", "Private notes", "e.g. pays by bank transfer, gate code 12"],
            ] as const
          ).map(([k, label, hint]) => (
            <label key={k} className="block text-sm font-semibold text-brown">
              {label}
              <textarea
                value={form[k]}
                onChange={(e) => edit(k, e.target.value)}
                placeholder={hint}
                rows={3}
                className={`mt-1 w-full rounded-lg border-2 px-3 py-2 text-base text-leaf-deep ${k === "dietary" && form.dietary.trim() ? "border-coral/60 bg-coral/5" : "border-border"}`}
              />
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={() => void save()} disabled={!dirty || saving}>
            <Save /> {saving ? "Saving…" : dirty ? "Save" : "Saved"}
          </Button>
          {dirty && (
            <Button variant="ghost" onClick={() => setDirty(false)}>
              Undo changes
            </Button>
          )}
        </div>

        {c.notes.length > 0 && (
          <p className="mt-4 text-sm italic text-brown">Contact note: {c.notes.join(" · ")}</p>
        )}

        <h3 className="mt-5 text-lg font-bold text-leaf-deep">From their orders</h3>
        {prefs.favourites.length > 0 && (
          <div className="mt-2">
            <div className="text-xs font-bold uppercase tracking-wider text-brown">Favourites</div>
            <Chips list={prefs.favourites} unit="ordered" />
          </div>
        )}
        {hasFromOrders ? (
          <dl className="mt-3 grid gap-3 md:grid-cols-2">
            {fromOrders
              .filter(([, list]) => list.length)
              .map(([label, list, alert]) => (
                <div
                  key={label}
                  className={`rounded-xl p-3 ${alert ? "bg-coral/10" : "bg-secondary/40"}`}
                >
                  <dt className="text-xs font-bold uppercase tracking-wider text-brown">{label}</dt>
                  <dd>
                    <Chips list={list} unit="time" />
                  </dd>
                </div>
              ))}
          </dl>
        ) : (
          prefs.favourites.length === 0 && (
            <p className="mt-1 text-sm text-brown">
              Nothing special asked for in their orders yet.
            </p>
          )
        )}
      </section>

      <section className="rounded-2xl border-2 border-border bg-white p-5">
        <h2 className="text-xl font-bold text-leaf-deep">Past orders</h2>
        {mine.length === 0 && oldOnly.length === 0 && (
          <p className="mt-2 text-brown">No orders on this site yet.</p>
        )}
        {mine.length > 0 && (
          <ul className="mt-3 space-y-2">
            {mine.map((o) => {
              const open = openId === o.id;
              const items = itemsByOrder[o.id] ?? [];
              return (
                <li
                  key={o.id}
                  className={`rounded-xl border-2 border-border p-3 ${o.simple_status === "cancelled" ? "opacity-60" : ""}`}
                >
                  <button
                    onClick={() => setOpenId(open ? null : o.id)}
                    aria-expanded={open}
                    className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
                  >
                    <span>
                      <span className="font-bold text-leaf-deep">{o.order_ref}</span>
                      <span className="ml-2 text-sm text-brown">
                        for {dateOnlyLabel(o.required_fulfillment_date)} · placed{" "}
                        {day(o.created_at)}
                      </span>
                      <span className="block text-sm text-brown">
                        {items.map((i) => `${i.quantity} × ${i.product_name}`).join(", ") || "—"}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-2 text-sm">
                      <span>{STATUS_LABEL[o.simple_status] ?? o.simple_status}</span>
                      {o.simple_status !== "cancelled" && !o.payment_received && (
                        <span className="font-semibold text-coral">unpaid</span>
                      )}
                      <span className="font-bold text-leaf-deep">{money(Number(o.total))}</span>
                      {open ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </span>
                  </button>
                  {open && (
                    <div className="mt-3">
                      <OrderDetail order={o} items={items} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {oldOnly.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-bold text-leaf-deep">From the old site</h3>
            <ul className="mt-1 grid gap-1 text-sm text-brown sm:grid-cols-2">
              {oldOnly.map((o) => (
                <li key={o.order_ref}>
                  {day(o.placed_at)} · {o.order_ref} · {money(Number(o.total))}
                </li>
              ))}
            </ul>
          </div>
        )}
        {c.importKeys.length > 0 && oldOrders === null && (
          <p className="mt-3 text-sm text-brown">
            Old-site orders are counted in the totals. To list them here, run
            customer-contacts-double-count-fix.sql.
          </p>
        )}
      </section>

      <section className="flex flex-wrap items-center gap-2 text-sm text-brown">
        {confirmRemove ? (
          <>
            <span>
              Take {c.name} off your customer list? Their orders stay, and you can bring them back.
            </span>
            <Button variant="destructive" size="sm" onClick={() => void toggleHidden()}>
              Yes, remove
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmRemove(false)}>
              Keep
            </Button>
          </>
        ) : hidden ? (
          <Button variant="outline" size="sm" onClick={() => void toggleHidden()}>
            <RotateCcw /> Put back on customer list
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmRemove(true)}>
            <UserX /> Remove from customer list
          </Button>
        )}
      </section>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/40 p-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-brown">{label}</div>
      <div className="text-base font-bold text-leaf-deep">{value}</div>
    </div>
  );
}

function Chips({ list, unit }: { list: Tally[]; unit: string }) {
  return (
    <ul className="mt-1 flex flex-wrap gap-1.5">
      {list.slice(0, 8).map((t) => (
        <li
          key={t.text}
          className="rounded-full bg-white px-2.5 py-0.5 text-sm text-leaf-deep ring-1 ring-border"
        >
          {t.text}
          {t.count > 1 && (
            <span className="ml-1 text-xs text-brown">
              ×{t.count}
              <span className="sr-only"> {unit}s</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
