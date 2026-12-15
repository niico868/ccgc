import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import {
  TREATS,
  addLine,
  lineLabel,
  linePrice,
  orderCount,
  orderMessage,
  orderTotal,
  setQty,
  treat,
  treatDateLabel,
  treatDates,
  type TreatCustomer,
  type TreatKey,
  type TreatLine,
} from "@/lib/christmas-treats";
import { sendOrderRequest } from "@/lib/chat-board";
import { normalizePhone, PHONE_ERROR } from "@/lib/whatsapp";
import { CHRISTMAS } from "@/lib/site-facts";
import { openChat } from "./ChatWidget";

const money = (n: number) => `$${n}`;
const CUSTOMER_KEY = "ccgc-xmas-customer-v1";

function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-full border border-[#1B1712]/15 bg-white" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="One less" className="grid h-9 w-9 place-items-center text-leaf-deep">
        <Minus className="h-4 w-4" />
      </button>
      <span className="w-6 text-center text-sm font-bold tabular-nums">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="One more" className="grid h-9 w-9 place-items-center text-leaf-deep">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

function Chips({ options, value, onChange, label }: { options: string[]; value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1B1712]/55">{label}</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            aria-pressed={value === o}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
              value === o ? "border-leaf-deep bg-leaf-deep text-cream" : "border-[#1B1712]/15 bg-white text-[#1B1712] hover:border-leaf-deep"
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Pick options for one product and add it to the order. */
function ProductPicker({ productKey, onAdd }: { productKey: TreatKey; onAdd: (l: TreatLine) => void }) {
  const p = treat(productKey);
  const [size, setSize] = useState(p.sizes[0].id);
  const [choices, setChoices] = useState<Record<string, string>>(() =>
    Object.fromEntries((p.choices ?? []).map((c) => [c.label, c.options[0]])),
  );
  const [qty, setQ] = useState(1);
  const unit = p.sizes.find((s) => s.id === size)?.price ?? p.sizes[0].price;

  return (
    <div className="space-y-3 rounded-2xl border border-[#C9A23A]/50 bg-[#FFF8EA] p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-display text-xl text-[#1B1712]">{p.name}</h3>
        <span className="text-lg font-bold text-leaf-deep">{money(unit)}</span>
      </div>
      <p className="text-sm text-[#1B1712]/70">{p.blurb}</p>
      {p.sizes.length > 1 && (
        <Chips
          label="Size"
          options={p.sizes.map((s) => `${s.label} · ${money(s.price)}`)}
          value={(() => {
            const s = p.sizes.find((x) => x.id === size)!;
            return `${s.label} · ${money(s.price)}`;
          })()}
          onChange={(v) => setSize(p.sizes.find((s) => v.startsWith(s.label))!.id)}
        />
      )}
      {(p.choices ?? []).map((c) => (
        <Chips key={c.label} label={c.label} options={c.options} value={choices[c.label]} onChange={(v) => setChoices((x) => ({ ...x, [c.label]: v }))} />
      ))}
      <div className="flex items-center justify-between gap-3 pt-1">
        <Stepper value={qty} onChange={(n) => setQ(Math.max(1, Math.min(50, n)))} label="How many" />
        <button
          type="button"
          onClick={() => {
            onAdd({ key: p.key, size, choices, qty });
            setQ(1);
          }}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[linear-gradient(135deg,#D9343A,#A50F14)] px-5 text-sm font-bold text-white"
        >
          <Plus className="h-4 w-4" /> Add {money(unit * qty)}
        </button>
      </div>
    </div>
  );
}

export function ChristmasOrderSheet({
  open,
  focus,
  lines,
  setLines,
  onClose,
}: {
  open: boolean;
  focus: TreatKey | null;
  lines: TreatLine[];
  setLines: (fn: (l: TreatLine[]) => TreatLine[]) => void;
  onClose: () => void;
}) {
  const dates = useMemo(() => treatDates(), []);
  const [picker, setPicker] = useState<TreatKey>(focus ?? "package");
  const [c, setC] = useState<TreatCustomer>({ name: "", phone: "", method: "Pickup", date: "", area: "", notes: "" });
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ name: string; phone: string; summary: string } | null>(null);

  useEffect(() => {
    if (focus) setPicker(focus);
  }, [focus, open]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? "null");
      if (saved?.name || saved?.phone) setC((x) => ({ ...x, name: saved.name ?? "", phone: saved.phone ?? "" }));
    } catch {
      /* nothing saved */
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  // Delivery comes with a Christmas Package; other treat orders are pickup.
  const canDeliver = lines.some((l) => l.key === "package");
  useEffect(() => {
    if (!canDeliver && c.method === "Delivery") setC((x) => ({ ...x, method: "Pickup" }));
  }, [canDeliver, c.method]);

  if (!open) return null;

  const total = orderTotal(lines);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!lines.length) return setError("Add at least one treat to your order.");
    const name = c.name.trim();
    if (name.length < 2) return setError("Please add your name.");
    const phone = normalizePhone(c.phone);
    if (!phone) return setError(PHONE_ERROR);
    if (c.method === "Delivery" && !c.area.trim()) return setError("Please add your delivery area.");
    setSending(true);
    try {
      const message = orderMessage(lines, { ...c, name, phone });
      await sendOrderRequest(message, name, phone);
      try {
        localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name, phone }));
      } catch {
        /* fine */
      }
      setDone({ name, phone, summary: `${lines.map(lineLabel).join("\n")}\nTotal ${money(total)}` });
      setLines(() => []);
    } catch {
      setError("Your order didn't go through just now. Please try again in a minute, or tap Ask us at the bottom of the page.");
    } finally {
      setSending(false);
    }
  }

  function finish() {
    const d = done;
    setDone(null);
    onClose();
    if (d) openChat({ orderPlaced: { name: d.name, contact: d.phone, summary: d.summary } });
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Your Christmas order">
      <div className="flex h-[100dvh] w-full max-w-xl flex-col overflow-hidden bg-cream text-[#1B1712] sm:h-auto sm:max-h-[92dvh] sm:rounded-3xl">
        <header className="flex items-center justify-between gap-3 bg-[#14301F] px-5 py-3 text-cream">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-citrus">Christmas treats</p>
            <h2 className="text-display text-xl text-white">{done ? "Order sent" : "Your order"}</h2>
          </div>
          <button type="button" onClick={done ? finish : onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </header>

        {done ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto p-8 text-center">
            <CheckCircle2 className="h-16 w-16 text-leaf" />
            <h3 className="text-display text-3xl">Thank you, {done.name.split(" ")[0]}!</h3>
            <p className="whitespace-pre-line rounded-2xl bg-white p-4 text-left text-sm shadow-card">{done.summary}</p>
            <p className="max-w-sm text-sm text-[#1B1712]/75">
              Cathy will message you on WhatsApp to confirm the day, delivery and payment. Nothing is charged until she confirms.
            </p>
            <button type="button" onClick={finish} className="h-12 rounded-full bg-leaf-deep px-8 text-sm font-bold text-cream">
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5">
              {/* 1. Pick */}
              <section aria-label="Add treats">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-leaf-deep">1 · Choose your treats</p>
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                  {TREATS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setPicker(t.key)}
                      aria-pressed={picker === t.key}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                        picker === t.key ? "bg-[#14301F] text-citrus" : "bg-white text-[#1B1712] ring-1 ring-[#1B1712]/10"
                      }`}
                    >
                      {t.key === "package" ? "Package" : t.name.replace("Christmas ", "")}
                    </button>
                  ))}
                </div>
                <div className="mt-3">
                  <ProductPicker key={picker} productKey={picker} onAdd={(l) => setLines((x) => addLine(x, l))} />
                </div>
              </section>

              {/* 2. Basket */}
              <section aria-label="In your order">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-leaf-deep">2 · In your order</p>
                {lines.length === 0 ? (
                  <p className="mt-2 rounded-2xl border border-dashed border-[#1B1712]/20 p-4 text-center text-sm text-[#1B1712]/60">
                    Nothing yet. Pick a treat above and tap Add.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#1B1712]/10 rounded-2xl bg-white shadow-card">
                    {lines.map((l, i) => (
                      <li key={i} className="flex items-center gap-3 p-3">
                        <div className="min-w-0 flex-1 text-sm">
                          <p className="font-semibold">{lineLabel(l).replace(/^\d+ × /, "")}</p>
                          <p className="text-[#1B1712]/60">{money(linePrice(l))}</p>
                        </div>
                        <Stepper value={l.qty} onChange={(n) => setLines((x) => setQty(x, i, n))} label={`How many ${treat(l.key).name}`} />
                        <button type="button" onClick={() => setLines((x) => setQty(x, i, 0))} aria-label="Remove" className="text-[#1B1712]/40 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* 3. Details */}
              <section aria-label="Your details" className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-leaf-deep">3 · Your details</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Name
                    <input
                      value={c.name}
                      onChange={(e) => setC({ ...c, name: e.target.value })}
                      autoComplete="name"
                      maxLength={80}
                      required
                      className="mt-1 h-11 w-full rounded-xl border border-[#1B1712]/15 bg-white px-3 text-base outline-none focus:border-leaf"
                    />
                  </label>
                  <label className="block text-sm font-semibold">
                    WhatsApp number
                    <input
                      value={c.phone}
                      onChange={(e) => setC({ ...c, phone: e.target.value })}
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="e.g. 4884248"
                      maxLength={20}
                      required
                      className="mt-1 h-11 w-full rounded-xl border border-[#1B1712]/15 bg-white px-3 text-base outline-none focus:border-leaf"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pickup or delivery">
                  {(["Pickup", "Delivery"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={c.method === m}
                      onClick={() => setC({ ...c, method: m })}
                      disabled={m === "Delivery" && !canDeliver}
                      className={`h-11 rounded-xl border text-sm font-bold disabled:opacity-40 ${c.method === m ? "border-leaf-deep bg-leaf-deep text-cream" : "border-[#1B1712]/15 bg-white"}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {!canDeliver && (
                  <p className="text-xs text-[#1B1712]/65">Delivery comes with the Christmas Package. Orders without a package are pickup.</p>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">
                    Preferred day
                    <select
                      value={c.date}
                      onChange={(e) => setC({ ...c, date: e.target.value })}
                      className="mt-1 h-11 w-full rounded-xl border border-[#1B1712]/15 bg-white px-3 text-base outline-none focus:border-leaf"
                    >
                      <option value="">Any day, Cathy will suggest</option>
                      {dates.map((d) => (
                        <option key={d} value={d}>{treatDateLabel(d)}</option>
                      ))}
                    </select>
                  </label>
                  {c.method === "Delivery" && (
                    <label className="block text-sm font-semibold">
                      Delivery area
                      <input
                        value={c.area}
                        onChange={(e) => setC({ ...c, area: e.target.value })}
                        placeholder="e.g. Trincity"
                        maxLength={120}
                        className="mt-1 h-11 w-full rounded-xl border border-[#1B1712]/15 bg-white px-3 text-base outline-none focus:border-leaf"
                      />
                    </label>
                  )}
                </div>
                <label className="block text-sm font-semibold">
                  Notes <span className="font-normal text-[#1B1712]/55">(optional)</span>
                  <textarea
                    value={c.notes}
                    onChange={(e) => setC({ ...c, notes: e.target.value })}
                    maxLength={300}
                    rows={2}
                    placeholder="Allergies, a message for a gift, anything else"
                    className="mt-1 w-full rounded-xl border border-[#1B1712]/15 bg-white px-3 py-2 text-base outline-none focus:border-leaf"
                  />
                </label>
                <p className="text-xs text-[#1B1712]/60">
                  Cathy confirms the pickup spot or delivery fee with you. Treat orders close {CHRISTMAS.orderCutoffLabel}.
                </p>
              </section>
            </div>

            <footer className="border-t border-[#1B1712]/10 bg-white px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
              {error && <p className="mb-2 text-sm font-semibold text-red-700" role="alert">{error}</p>}
              <button
                type="submit"
                disabled={sending || lines.length === 0}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-leaf-deep text-sm font-bold text-cream disabled:opacity-50"
              >
                <ShoppingBag className="h-4 w-4" />
                {sending ? "Sending…" : lines.length ? `Send order · ${orderCount(lines)} item${orderCount(lines) === 1 ? "" : "s"} · ${money(total)}` : "Add a treat to order"}
              </button>
              <p className="mt-1.5 text-center text-[11px] text-[#1B1712]/55">No payment now. Cathy confirms every order on WhatsApp.</p>
            </footer>
          </form>
        )}
      </div>
    </div>
  );
}
