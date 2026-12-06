import { Phone, MessageCircle, Copy, CheckSquare, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { customerWaLink } from "@/lib/whatsapp";
import { fmt } from "@/lib/menu-data";

export type CheckoutAttempt = Database["public"]["Tables"]["checkout_attempts"]["Row"];
const STAGES: Record<string, string> = {
  basket: "Left items in basket",
  checkout_started: "Opened checkout, did not submit",
  details_entered: "Filled in details, did not submit",
  submit_clicked: "Tried to submit; no confirmation recorded",
  failed: "Tried to submit but it failed",
};

function timeAgo(iso: string | null): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso ?? "").getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minutes ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hours ago`;
  return `${Math.floor(minutes / 1440)} days ago`;
}

export function UnfinishedOrders({ attempts, refresh, loading }: { attempts: CheckoutAttempt[]; refresh: () => Promise<void>; loading: boolean }) {
  const markContacted = async (id: string) => {
    const { error } = await supabase.from("checkout_attempts").update({ contacted_at: new Date().toISOString() }).eq("id", id);
    if (error) { toast.error("Could not mark this customer as contacted. Please try again."); return; }
    await refresh();
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display text-3xl text-leaf-deep">Unfinished orders</h1>
        <Button variant="outline" onClick={() => void refresh()}><RefreshCw /> Refresh</Button>
      </div>
      <p className="text-brown">Baskets and checkout attempts from the last 30 days. These are not confirmed orders.</p>
      {loading ? <p role="status" className="text-brown">Loading unfinished orders…</p> : attempts.length === 0 ? <p className="text-brown">No unfinished orders in the last 30 days.</p> : (
        <ul className="space-y-4">
          {attempts.map((a) => {
            const link = customerWaLink(a.phone, "Hi, this is Cathy's Clean Green Classics. We noticed your order didn't go through, can we help you finish it?");
            const items = Array.isArray(a.items) ? a.items : [];
            return (
              <li key={a.id} className={`rounded-xl border-2 bg-card p-5 ${a.contacted_at ? "border-border" : a.stage === "failed" || a.stage === "submit_clicked" ? "border-coral/50" : "border-border"}`}>
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="text-lg font-semibold text-leaf-deep">{a.customer_name || "Name not entered"}</h2>
                  <time dateTime={a.updated_at ?? undefined} className="text-sm text-brown">{timeAgo(a.updated_at)}</time>
                </div>
                <p className="text-brown">{a.phone || "No phone number entered"}</p>
                <p className="mt-2 font-semibold text-leaf-deep">{STAGES[a.stage] ?? a.stage}</p>
                {a.last_error && <p className="mt-2 break-words text-sm text-coral">{a.last_error}</p>}
                <ul className="mt-3 space-y-1 text-sm text-foreground">
                  {items.map((item, i) => {
                    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
                    return <li key={i}>{String(item["quantity"] ?? 1)} × {String(item["name"] ?? "Item")}{item["protein"] ? ` · ${String(item["protein"])}` : ""}</li>;
                  })}
                </ul>
                <p className="mt-2 text-sm text-brown">{a.fulfillment}{a.pickup_location ? ` · ${a.pickup_location}` : ""}{a.required_fulfillment_date ? ` · ${a.required_fulfillment_date}` : ""}</p>
                <p className="mt-2 font-semibold text-leaf-deep">Total: {fmt(Number(a.total ?? 0))}</p>
                {a.contacted_at && <p className="mt-2 text-sm text-brown">Contacted {new Date(a.contacted_at).toLocaleString("en-TT")}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  {a.phone ? <Button asChild variant="outline"><a href={`tel:${a.phone}`}><Phone /> Call</a></Button> : <Button variant="outline" disabled><Phone /> Call</Button>}
                  {link ? <Button asChild><a href={link} target="_blank" rel="noreferrer"><MessageCircle /> Open WhatsApp</a></Button> : <span title="No valid phone number on this order"><Button disabled><MessageCircle /> Open WhatsApp</Button></span>}
                  <Button variant="outline" disabled={!a.phone} onClick={() => { if (a.phone) void navigator.clipboard.writeText(a.phone).then(() => toast.success("Number copied")).catch(() => toast.error("Could not copy number")); }}><Copy /> Copy number</Button>
                  <Button variant="outline" disabled={Boolean(a.contacted_at)} onClick={() => void markContacted(a.id)}><CheckSquare /> {a.contacted_at ? "Contacted" : "Mark contacted"}</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}