import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, EyeOff, RefreshCw, Star, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Row = { id: string; author_name: string; body: string; rating: number; status: string; created_at: string; user_id: string | null };
type Filter = "pending" | "approved" | "hidden";

const LABEL: Record<Filter, string> = { pending: "Waiting for approval", approved: "On the website", hidden: "Hidden" };

/** Admin > Reviews: approve, hide or delete reviews visitors send from the homepage. */
export function ReviewsAdmin({ onPendingCount }: { onPendingCount?: (n: number) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<Filter>("pending");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from("reviews").select("id,author_name,body,rating,status,created_at,user_id").order("created_at", { ascending: false }).limit(500);
    setLoading(false);
    if (error) { toast.error("Could not load reviews."); return; }
    setRows((data ?? []) as Row[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const pending = rows.filter((r) => r.status === "pending").length;
  useEffect(() => { onPendingCount?.(pending); }, [pending, onPendingCount]);

  const setStatus = async (id: string, status: Filter) => {
    const { error } = await supabase.from("reviews").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)));
    toast.success(status === "approved" ? "Review is now on the website." : status === "hidden" ? "Review hidden." : "Moved back to waiting.");
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setRows((rs) => rs.filter((r) => r.id !== id));
    toast.success("Review deleted.");
  };

  const list = rows.filter((r) => r.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-display text-3xl text-leaf-deep">Reviews</h1>
          <p className="mt-1 text-base text-brown">Reviews from the website wait here until you approve them.</p>
        </div>
        <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border-2 border-border bg-white px-4 py-2 text-base font-semibold text-leaf-deep hover:bg-secondary">
          <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(LABEL) as Filter[]).map((f) => {
          const n = rows.filter((r) => r.status === f).length;
          return (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold ${filter === f ? "border-leaf-deep bg-leaf-deep text-cream" : "border-border bg-white text-leaf-deep"}`}>
              {LABEL[f]} ({n})
            </button>
          );
        })}
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border bg-white p-8 text-center text-base text-brown">
          {loading ? "Loading…" : filter === "pending" ? "No new reviews right now." : "Nothing here yet."}
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id} className="rounded-2xl border-2 border-border bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-semibold text-leaf-deep">{r.author_name}</span>
                  <span className="flex" aria-label={`${r.rating} stars`}>
                    {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-4 w-4 ${i < r.rating ? "fill-citrus text-citrus" : "text-muted-foreground/40"}`} />)}
                  </span>
                </div>
                <span className="text-sm text-brown">
                  {new Date(r.created_at).toLocaleString("en-TT", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                  {" · "}{r.user_id ? "Signed-in customer" : "Guest"}
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-base leading-relaxed text-foreground">{r.body}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {r.status !== "approved" && (
                  <button onClick={() => void setStatus(r.id, "approved")} className="inline-flex items-center gap-2 rounded-xl bg-leaf-deep px-4 py-2 text-base font-semibold text-cream hover:opacity-90">
                    <Check className="h-5 w-5" /> Approve
                  </button>
                )}
                {r.status !== "hidden" && (
                  <button onClick={() => void setStatus(r.id, "hidden")} className="inline-flex items-center gap-2 rounded-xl border-2 border-border bg-white px-4 py-2 text-base font-semibold text-leaf-deep hover:bg-secondary">
                    <EyeOff className="h-5 w-5" /> Hide
                  </button>
                )}
                <button
                  onClick={() => { if (window.confirm(`Delete ${r.author_name}'s review for good?`)) void remove(r.id); }}
                  className="inline-flex items-center gap-2 rounded-xl border-2 border-coral/40 bg-white px-4 py-2 text-base font-semibold text-coral hover:bg-coral/10"
                >
                  <Trash2 className="h-5 w-5" /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
