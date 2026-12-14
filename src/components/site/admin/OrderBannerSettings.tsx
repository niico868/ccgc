import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { bannerText, countdownLabel, daysUntil, DEFAULT_ORDER_BANNER, isBannerClosed, isBannerVisible, isIsoDate, normalizeBanner, type OrderBanner } from "@/lib/order-banner";

/** Admin > Settings card for the homepage "orders close" banner. */
export function OrderBannerSettings() {
  const [b, setB] = useState<OrderBanner>(DEFAULT_ORDER_BANNER);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [missingTable, setMissingTable] = useState(false);

  useEffect(() => {
    void Promise.resolve(supabase.from("site_settings").select("value").eq("key", "order_banner").maybeSingle()).then(({ data, error }) => {
      if (error) setMissingTable(true);
      else if (data) setB(normalizeBanner(data.value));
      setReady(true);
    });
  }, []);

  const save = async () => {
    if (!isIsoDate(b.close_date)) { toast.error("Pick a date."); return; }
    setSaving(true);
    if (b.reopen_date && (!isIsoDate(b.reopen_date) || b.reopen_date <= b.close_date)) { toast.error("The reopen date must be after the close date."); return; }
    const value = { enabled: b.enabled, close_date: b.close_date, message: b.message.trim() || DEFAULT_ORDER_BANNER.message, reopen_date: b.reopen_date || undefined, closed_message: b.closed_message?.trim() || DEFAULT_ORDER_BANNER.closed_message };
    const { error } = await supabase.from("site_settings").upsert({ key: "order_banner", value }, { onConflict: "key" });
    setSaving(false);
    if (error) { toast.error(missingTable ? "Run the reviews-and-order-banner SQL in Supabase first." : error.message); return; }
    toast.success("Banner saved. It's live on the homepage now.");
  };

  const days = isIsoDate(b.close_date) ? daysUntil(b.close_date) : 0;
  const preview = isIsoDate(b.close_date) ? bannerText(b) : "";

  return (
    <div className="rounded-2xl border-2 border-border bg-white p-5">
      <h3 className="inline-flex items-center gap-2 text-display text-xl text-leaf-deep"><CalendarClock className="h-5 w-5" /> Homepage "orders close" banner</h3>
      <p className="mt-1 text-base text-brown">Change the date or wording and press Save. Write <b>{"{date}"}</b> where the date should go. With a reopen date, the banner switches to the closed message after the close date and hides on the reopen date. Without one, it hides after the close date.</p>
      {missingTable && ready && (
        <p className="mt-3 rounded-xl bg-coral/10 px-4 py-3 text-sm text-[#7A2E1A]">The banner settings table isn't set up yet, so the homepage is showing the built-in default. Run <b>reviews-and-order-banner.sql</b> in Supabase, then save here.</p>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr]">
        <label className="block">
          <span className="text-sm font-semibold text-leaf-deep">Orders close on</span>
          <input type="date" value={b.close_date} onChange={(e) => setB({ ...b, close_date: e.target.value })} className="mt-1 h-12 w-full rounded-xl border-2 border-border bg-background px-3 text-base" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-leaf-deep">Message</span>
          <input value={b.message} maxLength={160} onChange={(e) => setB({ ...b, message: e.target.value })} className="mt-1 h-12 w-full rounded-xl border-2 border-border bg-background px-3 text-base" />
        </label>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr]">
        <label className="block">
          <span className="text-sm font-semibold text-leaf-deep">Orders reopen on (optional)</span>
          <input type="date" value={b.reopen_date ?? ""} onChange={(e) => setB({ ...b, reopen_date: e.target.value || undefined })} className="mt-1 h-12 w-full rounded-xl border-2 border-border bg-background px-3 text-base" />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-leaf-deep">Closed message (use {"{date}"}, {"{day}"} and {"{reopen}"})</span>
          <input value={b.closed_message ?? ""} maxLength={160} onChange={(e) => setB({ ...b, closed_message: e.target.value })} className="mt-1 h-12 w-full rounded-xl border-2 border-border bg-background px-3 text-base" />
        </label>
      </div>
      <label className="mt-4 inline-flex cursor-pointer items-center gap-3 text-base font-semibold text-leaf-deep">
        <input type="checkbox" checked={b.enabled} onChange={(e) => setB({ ...b, enabled: e.target.checked })} className="h-5 w-5 accent-[#1F5A35]" />
        Show the banner on the homepage
      </label>
      {preview && (
        <div className={`mt-4 rounded-xl bg-[linear-gradient(100deg,#FFF4E8,#FCE3C2)] px-4 py-3 text-base font-semibold text-[#7A2E1A] ${isBannerVisible(b) ? "" : "opacity-50"}`}>
          Preview: {preview} <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs uppercase tracking-wider text-[#B83D22]">{isBannerClosed(b) ? "Closed until reopen" : days >= 0 ? countdownLabel(days) : "Date has passed, hidden"}</span>
        </div>
      )}
      <button onClick={() => void save()} disabled={saving || !ready} className="mt-4 inline-flex h-12 items-center rounded-xl bg-leaf-deep px-6 text-base font-semibold text-cream hover:opacity-90 disabled:opacity-60">
        {saving ? "Saving…" : "Save banner"}
      </button>
    </div>
  );
}
