import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Link2, MessageCircle, RefreshCw, Undo2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { fmtPoints } from "@/lib/loyalty";
import { customerWaLink } from "@/lib/whatsapp";

type Row = Database["public"]["Functions"]["admin_loyalty_claims"]["Returns"][number];
type Status = "pending" | "check_again" | "approved";
type Match = {
  id: string;
  order_ref: string;
  customer_name: string | null;
  phone: string | null;
  created_at: string;
  required_fulfillment_date: string | null;
  loyalty_points: number;
  items: unknown;
};

const LABEL: Record<Status, string> = {
  pending: "To check",
  check_again: "Asked to check again",
  approved: "Points added",
};
const DAY = 24 * 60 * 60 * 1000;
const SOFT =
  "inline-flex items-center gap-2 rounded-xl border-2 border-border bg-white px-4 py-2 text-base font-semibold text-leaf-deep hover:bg-secondary disabled:opacity-60";
const MAIN =
  "inline-flex items-center gap-2 rounded-xl bg-leaf-deep px-4 py-2 text-base font-semibold text-cream hover:opacity-90 disabled:opacity-60";

const showDay = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-TT", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** Admin > Points requests: customers asking for points from orders placed without signing in. */
export function LoyaltyClaimsAdmin({ onPendingCount }: { onPendingCount?: (n: number) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<Status>("pending");
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("admin_loyalty_claims");
    setLoading(false);
    if (error) {
      if (error.code === "PGRST202") setMissing(true);
      else toast.error("Could not load the points requests.");
      return;
    }
    setMissing(false);
    setRows(data ?? []);
  }, []);
  useEffect(() => void load(), [load]);

  const pending = rows.filter((r) => r.status === "pending").length;
  useEffect(() => onPendingCount?.(pending), [pending, onPendingCount]);

  const list = rows.filter((r) => r.status === filter);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-display text-3xl text-leaf-deep">Points requests</h1>
          <p className="mt-1 max-w-2xl text-base text-brown">
            Orders customers placed without signing in. We promise an answer within 48 hours.
          </p>
        </div>
        <button onClick={() => void load()} className={SOFT}>
          <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(LABEL) as Status[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold ${filter === f ? "border-leaf-deep bg-leaf-deep text-cream" : "border-border bg-white text-leaf-deep"}`}
          >
            {LABEL[f]} ({rows.filter((r) => r.status === f).length})
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border bg-white p-8 text-center text-base text-brown">
          {missing
            ? "This page needs its database setup first: run loyalty-points-requests-and-leaderboard.sql in Supabase."
            : loading
              ? "Loading…"
              : "Nothing here right now."}
        </div>
      ) : (
        <ul className="space-y-4">
          {list.map((r) => (
            <Request key={r.id} row={r} onAnswered={load} />
          ))}
        </ul>
      )}
    </div>
  );
}

function Request({ row, onAnswered }: { row: Row; onAnswered: () => Promise<void> }) {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [points, setPoints] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const open = row.status !== "approved";
  const late = row.status === "pending" && Date.now() - Date.parse(row.created_at) > 2 * DAY;
  const wa = customerWaLink(
    row.phone,
    `Hi ${row.customer_name ?? ""}, this is Cathy's Clean Green Classics about your Green Points for ${showDay(row.order_date)}.`,
  );

  // Guest orders placed or delivered within three days of the date they gave.
  const find = async () => {
    setBusy(true);
    const at = Date.parse(`${row.order_date}T12:00:00-04:00`);
    const from = new Date(at - 3.5 * DAY).toISOString();
    const to = new Date(at + 3.5 * DAY).toISOString();
    const { data, error } = await supabase
      .from("orders")
      .select(
        "id,order_ref,customer_name,phone,created_at,required_fulfillment_date,loyalty_points,items",
      )
      .is("user_id", null)
      .neq("status", "cancelled")
      .or(
        `and(created_at.gte.${from},created_at.lte.${to}),and(required_fulfillment_date.gte.${from.slice(0, 10)},required_fulfillment_date.lte.${to.slice(0, 10)})`,
      )
      .order("created_at")
      .limit(60);
    setBusy(false);
    if (error) toast.error("Could not look up the orders.");
    else setMatches(data as unknown as Match[]);
  };

  const send = async (
    status: "approved" | "check_again",
    extra: { _order_id?: string; _points?: number } = {},
  ) => {
    setBusy(true);
    const { error } = await supabase.rpc("admin_answer_loyalty_claim", {
      _claim_id: row.id,
      _status: status,
      _reply: reply,
      ...extra,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(
      status === "approved"
        ? "Points added. They can see it on their page."
        : "They'll see your note on their Green Points page.",
    );
    await onAnswered();
  };

  return (
    <li className="rounded-2xl border-2 border-border bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-lg font-semibold text-leaf-deep">
          {row.customer_name || row.email}
        </span>
        <span className={`text-sm ${late ? "font-bold text-coral" : "text-brown"}`}>
          Sent {showDay(row.created_at)}
          {late && ", over 48 hours ago"}
        </span>
      </div>
      <div className="text-sm text-brown">
        {[row.customer_name && row.email, row.phone].filter(Boolean).join(", ")}
      </div>
      <p className="mt-3 text-base">
        <b className="text-leaf-deep">{showDay(row.order_date)}:</b>{" "}
        <span className="whitespace-pre-wrap break-words">{row.items}</span>
      </p>
      {row.contact && (
        <p className="mt-1 text-base">
          <b className="text-leaf-deep">Name or number on the order:</b> {row.contact}
        </p>
      )}
      {row.reply && (
        <p className="mt-1 text-base">
          <b className="text-leaf-deep">Your note:</b> {row.reply}
        </p>
      )}
      {!open && (
        <p className="mt-1 text-base text-brown">
          {row.linked_order_id
            ? "The order is on their account."
            : `${fmtPoints(Number(row.points_awarded))} points added by hand.`}
        </p>
      )}
      {open && (
        <div className="mt-4 space-y-4 border-t border-border pt-4">
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} onClick={() => void find()} className={MAIN}>
              <Link2 className="h-5 w-5" /> Find the order
            </button>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className={SOFT}>
                <MessageCircle className="h-5 w-5" /> WhatsApp them
              </a>
            )}
          </div>
          {matches &&
            (matches.length === 0 ? (
              <p className="text-base text-brown">
                No guest orders within three days of that date. You can add the points by hand, or
                ask them to check the date.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {matches.map((m) => (
                  <li
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 text-sm">
                      <b className="text-leaf-deep">{m.order_ref}</b> {m.customer_name}, {m.phone}
                      <div className="text-brown">
                        {showDay(m.required_fulfillment_date ?? m.created_at)}:{" "}
                        {(Array.isArray(m.items) ? m.items : [])
                          .map(
                            (i: { quantity?: number; name?: string }) =>
                              `${i.quantity ?? 1} ${i.name ?? "item"}`,
                          )
                          .join(", ")}
                      </div>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Put ${m.order_ref} on ${row.customer_name || row.email}'s account? They will see the order's details.`,
                          )
                        )
                          void send("approved", { _order_id: m.id });
                      }}
                      className={SOFT}
                    >
                      This one, {fmtPoints(Number(m.loyalty_points))} points
                    </button>
                  </li>
                ))}
              </ul>
            ))}
          <label className="block text-sm font-semibold text-leaf-deep">
            Note to the customer (optional)
            <input
              value={reply}
              maxLength={600}
              onChange={(e) => setReply(e.target.value)}
              placeholder="We found an order on the 12th, could it be that one?"
              className="mt-1 h-11 w-full rounded-xl border border-border bg-background px-3 text-base font-normal"
            />
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-sm font-semibold text-leaf-deep">
              Points by hand
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                className="mt-1 block h-11 w-28 rounded-xl border border-border bg-background px-3 text-base font-normal"
              />
            </label>
            <button
              disabled={busy || !(Number(points) > 0)}
              onClick={() => void send("approved", { _points: Number(points) })}
              className={SOFT}
            >
              <Check className="h-5 w-5" /> Add these points
            </button>
            <button disabled={busy} onClick={() => void send("check_again")} className={SOFT}>
              <Undo2 className="h-5 w-5" /> Ask them to check again
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
