import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Section } from "@/components/site/Section";
import { useBasket } from "@/lib/basket";
import { FOOD_MIN, DRINK_MIN, fmt } from "@/lib/menu-data";
import { Minus, Plus, Trash2, ShoppingBasket, AlertCircle } from "lucide-react";
import { OrderDatePicker } from "@/components/site/OrderDatePicker";
import { privatePageHead } from "@/lib/private-page-head";
import { normalizePhone, PHONE_ERROR } from "@/lib/whatsapp";
import { saveCheckoutAttempt } from "@/lib/checkout-attempts";
import { readEarlyContact, writeEarlyContact } from "@/lib/early-contact";

export const Route = createFileRoute("/basket")({
  head: () => privatePageHead("Your Basket | Cathy's Clean Green Classics", "Review your selected salads, healthy meals and drinks before checkout."),
  component: Basket,
});

function Basket() {
  const { lines, setQty, remove, subtotal, foodCount, drinkCount, foodOk, drinkOk, minMet, unavailableLines, fulfillment, setFulfillment, attemptKey, fulfillmentDate } = useBasket();
  const navigate = useNavigate();
  const [contact, setContact] = useState({ name: "", phone: "" });
  const [contactTried, setContactTried] = useState(false);
  useEffect(() => { setContact(readEarlyContact()); }, []);
  const contactPhone = normalizePhone(contact.phone);
  const contactOk = contact.name.trim().length >= 2 && Boolean(contactPhone);

  const continueToCheckout = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!minMet) return;
    setContactTried(true);
    if (!contactOk) return;
    writeEarlyContact({ name: contact.name.trim(), phone: contact.phone.trim() });
    saveCheckoutAttempt(attemptKey, {
      stage: "details_entered", customer_name: contact.name.trim(), phone: contactPhone,
      items: lines, item_count: lines.reduce((n, l) => n + l.quantity, 0), subtotal, total: subtotal,
      fulfillment, required_fulfillment_date: fulfillmentDate,
    });
    navigate({ to: "/checkout" });
  };

  if (lines.length === 0) {
    return (
      <Section className="py-20 text-center">
        <ShoppingBasket className="mx-auto h-12 w-12 text-leaf-deep" />
        <h1 className="mt-4 text-display text-3xl text-leaf-deep">Your basket is empty</h1>
        <p className="mt-2 text-muted-foreground">Take a look at the menu and start adding a few classics.</p>
        <Link to="/salads" className="mt-6 inline-flex h-11 items-center rounded-full bg-leaf-deep px-6 text-sm font-semibold text-cream hover:opacity-90">
          Browse menu
        </Link>
      </Section>
    );
  }

  return (
    <Section className="py-12">
      <h1 className="text-display text-3xl text-leaf-deep lg:text-4xl">Your Basket</h1>
      <OrderDatePicker />

      <div className="mt-6 rounded-2xl border border-border bg-card p-4">
        <div className="text-sm font-semibold text-leaf-deep">How would you like to get your order?</div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(["Delivery", "Pickup"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFulfillment(option)}
              aria-pressed={fulfillment === option}
              className={`rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${
                fulfillment === option ? "border-leaf-deep bg-leaf-deep/10 text-leaf-deep" : "border-border bg-background text-foreground/80 hover:border-leaf-deep"
              }`}
            >
              {option}
              <span className="block text-[11px] font-normal text-muted-foreground">
                {option === "Delivery" ? `Minimum ${FOOD_MIN} food items or ${DRINK_MIN} drinks` : "No minimum order"}
              </span>
            </button>
          ))}
        </div>
      </div>

      {minMet ? (
        <div className="mt-6 rounded-2xl border border-leaf-soft/40 bg-leaf-soft/10 p-4 text-sm font-semibold text-leaf-deep">
          {fulfillment === "Pickup" ? "You can check out when you're ready." : "Minimum reached, you can check out when you're ready."}
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-coral/40 bg-coral/10 p-4 text-sm">
          {!foodOk && (
            <div className="flex items-center gap-2 text-coral">
              <AlertCircle className="h-4 w-4" />
              You need at least {FOOD_MIN} food items for delivery, or choose pickup for any amount. Salads and healthy meals can be combined. You currently have {foodCount}.
            </div>
          )}
          {!drinkOk && (
            <div className="flex items-center gap-2 text-coral">
              <AlertCircle className="h-4 w-4" />
              You need at least {DRINK_MIN} drinks for delivery, or choose pickup for any amount. Juices and ginger shots can be combined. You currently have {drinkCount}.
            </div>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {lines.map((l) => {
            const base = l.basePrice ?? (l.unitPrice - (l.seafood ? 5 : 0));
            const seafoodAdd = l.seafoodAdd ?? (l.seafood ? 5 : 0);
            return (
              <li key={l.lineId} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-card">
                <div className="flex-1">
                  <div className="font-semibold text-leaf-deep">{l.name}</div>
                  {unavailableLines.some((i) => i.lineId === l.lineId) && <p className="text-sm font-semibold text-coral">Unavailable for your selected week. Remove this meal or change the date.</p>}
                  <div className="text-xs text-muted-foreground">
                    {[l.size, l.protein].filter(Boolean).join(" · ") || "Standard"}
                  </div>
                  {l.preferences && (
                    <div className="text-xs text-brown">No: {l.preferences}</div>
                  )}
                  {l.seafood ? (
                    <div className="mt-1 text-[11px] leading-snug text-brown">
                      Base {fmt(base)} each. Premium protein addition {fmt(seafoodAdd)} per item. Adjusted {fmt(l.unitPrice)} each.
                    </div>
                  ) : null}
                  <div className="mt-1 text-sm font-bold text-leaf-deep">
                    {fmt(l.unitPrice * l.quantity)}
                    <span className="text-[11px] font-medium text-muted-foreground"> ({fmt(l.unitPrice)} each × {l.quantity})</span>
                  </div>
                </div>
                <div className="inline-flex items-center rounded-full border border-border bg-background">
                  <button onClick={() => setQty(l.lineId, l.quantity - 1)} className="inline-flex h-9 w-9 items-center justify-center text-leaf-deep hover:text-leaf-soft" aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
                  <span className="min-w-6 text-center text-sm font-bold">{l.quantity}</span>
                  <button onClick={() => setQty(l.lineId, l.quantity + 1)} className="inline-flex h-9 w-9 items-center justify-center text-leaf-deep hover:text-leaf-soft" aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
                </div>
                <button onClick={() => remove(l.lineId)} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-coral" aria-label="Remove">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>

        <aside className="h-fit rounded-2xl border border-border bg-card p-6 shadow-card">
          <div className="text-display text-lg text-leaf-deep">Order summary</div>
          <div className="mt-3 flex justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-bold">{fmt(subtotal)}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Delivery minimums: 5 food items (salads and healthy meals combined) and 6 drinks (juices and ginger shots combined). Pickup has no minimum. Final total, including delivery, is confirmed by Cathy's team after you submit.</p>
          {(() => {
            const foodShort = foodCount > 0 && !foodOk ? FOOD_MIN - foodCount : 0;
            const drinkShort = drinkCount > 0 && !drinkOk ? DRINK_MIN - drinkCount : 0;
            let label = "Continue to checkout";
            if (unavailableLines.length) label = "Remove unavailable meals or change date";
            if (!minMet) {
              if (foodShort > 0 && drinkShort === 0) label = `Add ${foodShort} more food items to complete order`;
              else if (drinkShort > 0 && foodShort === 0) label = `Add ${drinkShort} more drinks to complete order`;
              else if (foodShort > 0 && drinkShort > 0) label = `Add ${foodShort} food + ${drinkShort} drinks to complete order`;
              else if (!unavailableLines.length) label = "Choose an available date";
            }
            const field = "h-11 w-full rounded-xl border border-border bg-background px-4 text-sm outline-none focus:border-leaf-deep transition";
            return (
              <>
              {minMet && (
                <div className="mt-5 space-y-3 rounded-xl border border-border bg-cream/40 p-4">
                  <p className="text-sm font-semibold text-leaf-deep">Who is this order for?</p>
                  <p className="text-xs text-muted-foreground">We only use this to confirm your order on WhatsApp, or to help if something goes wrong.</p>
                  <input
                    placeholder="Your name"
                    aria-label="Your name"
                    autoComplete="name"
                    value={contact.name}
                    onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                    className={field}
                  />
                  <input
                    placeholder="WhatsApp number, e.g. 777 1234"
                    aria-label="WhatsApp number"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={contact.phone}
                    onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
                    className={field}
                  />
                  {contactTried && !contactOk && (
                    <p role="alert" className="text-xs font-semibold text-coral">
                      {contact.name.trim().length < 2 ? "Please add your name." : PHONE_ERROR}
                    </p>
                  )}
                </div>
              )}
              <Link
                to={minMet ? "/checkout" : "/basket"}
                onClick={continueToCheckout}
                aria-disabled={!minMet}
                className={`mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl px-3 text-center text-sm font-semibold transition ${
                  minMet ? "bg-leaf-deep text-cream hover:opacity-90" : "cursor-not-allowed bg-muted-foreground/30 text-muted-foreground"
                }`}
              >
                {label}
              </Link>
              {minMet && <p className="mt-2 text-center text-xs text-muted-foreground">Your order is not sent yet. You will review and submit it on the next page.</p>}
              </>
            );
          })()}
          <Link to="/salads" className="mt-2 inline-flex h-11 w-full items-center justify-center rounded-xl border border-border text-sm font-semibold hover:border-leaf-deep hover:text-leaf-deep">
            Add more items
          </Link>
        </aside>
      </div>
    </Section>
  );
}
