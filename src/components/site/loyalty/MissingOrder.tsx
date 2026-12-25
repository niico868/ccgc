import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fmtPoints } from "@/lib/loyalty";
import { ttTodayISO } from "@/lib/order-banner";
import type { Claim } from "./useGreenPoints";
import { SignIn } from "./SignIn";

const FIELD =
  "mt-2 w-full rounded-xl border border-leaf-deep/35 bg-white px-4 text-base outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-deep";

const day = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-TT", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

function answer(c: Claim) {
  if (c.status === "pending") return "We're checking this one.";
  if (c.status === "check_again")
    return c.reply || "We couldn't find this one yet. Please check the date and send it again.";
  if (Number(c.points_awarded) > 0)
    return `Added to your account: ${fmtPoints(Number(c.points_awarded))} points. ${c.reply ?? ""}`;
  return `This order and its points are on your account now. ${c.reply ?? ""}`;
}

/** Signed-in customers send the date and items of an order that isn't on their account yet. */
export function MissingOrder({
  signedIn,
  claims,
  onSent,
}: {
  signedIn: boolean;
  claims: Claim[];
  onSent: () => Promise<void>;
}) {
  const [date, setDate] = useState("");
  const [items, setItems] = useState("");
  const [contact, setContact] = useState("");
  const [sending, setSending] = useState(false);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    const { error } = await supabase.rpc("submit_loyalty_claim", {
      _order_date: date,
      _items: items,
      _contact: contact,
    });
    setSending(false);
    if (error) {
      // P0001 is a message written for customers in the database function.
      toast.error(
        error.code === "P0001"
          ? error.message
          : "That didn't send. Please try again in a few minutes.",
      );
      return;
    }
    setDate("");
    setItems("");
    toast.success("Got it. We'll get back to you within 48 hours.");
    await onSent();
  };

  if (!signedIn)
    return (
      <div>
        <p className="max-w-lg text-lg leading-relaxed">
          Sign in first, so we know whose account to add the points to. Then you can send us the
          date and what you had.
        </p>
        <SignIn className="mt-6" />
      </div>
    );

  return (
    <div>
      <form onSubmit={(e) => void send(e)} className="space-y-5">
        <label className="block font-semibold text-leaf-deep">
          Date you ordered
          <input
            type="date"
            required
            value={date}
            min="2020-01-01"
            max={ttTodayISO()}
            onChange={(e) => setDate(e.target.value)}
            className={`${FIELD} h-12 font-normal text-foreground`}
          />
          <span className="mt-1.5 block font-normal text-brown">Your best guess is fine.</span>
        </label>
        <label className="block font-semibold text-leaf-deep">
          What you ordered
          <textarea
            required
            minLength={2}
            maxLength={600}
            rows={3}
            value={items}
            onChange={(e) => setItems(e.target.value)}
            placeholder="5 chicken salads and 6 juices"
            className={`${FIELD} py-3 font-normal text-foreground`}
          />
        </label>
        <label className="block font-semibold text-leaf-deep">
          Name or number on the order, if it was different
          <input
            maxLength={120}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            className={`${FIELD} h-12 font-normal text-foreground`}
          />
        </label>
        <button
          type="submit"
          disabled={sending}
          className="btn-glow inline-flex h-12 items-center rounded-full bg-leaf-deep px-8 text-base font-semibold text-cream focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-leaf-deep disabled:opacity-60"
        >
          {sending ? "Sending…" : "Send it to the team"}
        </button>
      </form>
      {claims.length > 0 && (
        <div className="mt-10">
          <h3 className="font-sans text-lg font-semibold text-leaf-deep">Orders you've sent us</h3>
          <ul className="mt-3 divide-y divide-citrus border-y border-citrus">
            {claims.map((c) => (
              <li key={c.id} className="py-4">
                <div className="font-semibold">{day(c.order_date)}</div>
                <div className="break-words text-brown">{c.items}</div>
                <div className="mt-1 text-leaf-deep">{answer(c)}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
