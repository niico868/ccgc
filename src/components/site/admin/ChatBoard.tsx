import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, ChevronDown, ChevronUp, MessageCircle, RefreshCw, ShoppingBag, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { customerWaLink } from "@/lib/whatsapp";

type Conversation = {
  id: string;
  visitor_name: string | null;
  visitor_contact: string | null;
  page: string | null;
  order_relevant: boolean;
  needs_follow_up: boolean;
  handed_off: boolean;
  status: "new" | "seen" | "done";
  message_count: number;
  created_at: string;
  last_message_at: string;
};
type Line = { id: number; role: "user" | "assistant"; content: string; created_at: string };
type Filter = "open" | "orders" | "follow" | "done" | "all";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "open", label: "To read" },
  { key: "orders", label: "Order chats" },
  { key: "follow", label: "Needs follow-up" },
  { key: "done", label: "Done" },
  { key: "all", label: "All" },
];

// The board tables are not in the generated types yet.
const db = supabase as unknown as { from: (t: string) => any };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-TT", { timeZone: "America/Port_of_Spain", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Admin > Chats: every website chat, tied to the visitor's name and contact when they gave one. */
export function ChatBoard() {
  const [rows, setRows] = useState<Conversation[]>([]);
  const [filter, setFilter] = useState<Filter>("open");
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [lines, setLines] = useState<Record<string, Line[]>>({});

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await db
      .from("chat_conversations")
      .select("id,visitor_name,visitor_contact,page,order_relevant,needs_follow_up,handed_off,status,message_count,created_at,last_message_at")
      .gt("message_count", 1)
      .order("last_message_at", { ascending: false })
      .limit(300);
    setLoading(false);
    if (error) {
      toast.error(/does not exist|schema cache/i.test(error.message) ? "Chats need the chat-message-board.sql setup first." : "Could not load chats.");
      return;
    }
    setRows((data ?? []) as Conversation[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const toggle = async (c: Conversation) => {
    if (openId === c.id) { setOpenId(null); return; }
    setOpenId(c.id);
    if (!lines[c.id]) {
      const { data, error } = await db.from("chat_messages").select("id,role,content,created_at").eq("conversation_id", c.id).order("id");
      if (error) { toast.error("Could not load this chat."); return; }
      setLines((l) => ({ ...l, [c.id]: (data ?? []) as Line[] }));
    }
    if (c.status === "new") void setStatus(c.id, "seen", true);
  };

  const setStatus = async (id: string, status: Conversation["status"], quiet = false) => {
    const { error } = await db.from("chat_conversations").update({ status }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)));
    if (!quiet) toast.success(status === "done" ? "Marked done." : "Moved back to the board.");
  };

  const remove = async (id: string) => {
    if (!window.confirm("Delete this chat for good?")) return;
    const { error } = await db.from("chat_conversations").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    setRows((rs) => rs.filter((r) => r.id !== id));
  };

  const list = useMemo(() => rows.filter((r) => {
    if (filter === "all") return true;
    if (filter === "done") return r.status === "done";
    if (r.status === "done") return false;
    if (filter === "orders") return r.order_relevant;
    if (filter === "follow") return r.needs_follow_up || r.handed_off;
    return true;
  }), [rows, filter]);

  const unread = rows.filter((r) => r.status === "new").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-display text-3xl text-leaf-deep">Chats</h1>
          <p className="mt-1 text-base text-brown">Every chat from the website assistant. {unread > 0 && <strong>{unread} new.</strong>}</p>
        </div>
        <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border-2 border-border bg-white px-4 py-2 text-base font-semibold text-leaf-deep hover:bg-secondary">
          <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button key={f.key} onClick={() => setFilter(f.key)} className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold ${filter === f.key ? "border-leaf-deep bg-leaf-deep text-cream" : "border-border bg-white text-leaf-deep"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-10 text-center text-base text-brown">Loading chats…</p>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border bg-white p-10 text-center text-lg text-brown">No chats here.</div>
      ) : (
        <ul className="space-y-3">
          {list.map((c) => {
            const wa = c.visitor_contact ? customerWaLink(c.visitor_contact, `Hi${c.visitor_name ? ` ${c.visitor_name}` : ""}, this is Cathy from Cathy's Clean Green Classics, following up on your chat on our website.`) : null;
            const isOpen = openId === c.id;
            return (
              <li key={c.id} className={`rounded-2xl border-2 bg-white p-4 shadow-sm ${c.status === "new" ? "border-leaf-deep/50" : "border-border"} ${c.status === "done" ? "opacity-70" : ""}`}>
                <button onClick={() => void toggle(c)} className="flex w-full items-start justify-between gap-3 text-left">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-lg font-semibold text-leaf-deep">
                      {c.visitor_name || "Visitor (no name given)"}
                      {c.status === "new" && <span className="rounded-full bg-leaf-deep px-2 py-0.5 text-xs text-cream">New</span>}
                      {c.order_relevant && <span className="inline-flex items-center gap-1 rounded-full bg-[#FDE7C8] px-2 py-0.5 text-xs text-[#8A4B00]"><ShoppingBag className="h-3 w-3" /> Order</span>}
                      {(c.needs_follow_up || c.handed_off) && <span className="rounded-full bg-[#FFE1DB] px-2 py-0.5 text-xs text-[#9B2C1B]">Follow up</span>}
                    </div>
                    <div className="text-sm text-brown">
                      {c.visitor_contact || "No contact given"} · {c.message_count} messages · {when(c.last_message_at)}{c.page ? ` · ${c.page}` : ""}
                    </div>
                  </div>
                  {isOpen ? <ChevronUp className="h-5 w-5 shrink-0" /> : <ChevronDown className="h-5 w-5 shrink-0" />}
                </button>

                {isOpen && (
                  <div className="mt-3 space-y-3">
                    <div className="max-h-96 space-y-2 overflow-y-auto rounded-xl bg-cream p-3">
                      {(lines[c.id] ?? []).map((l) => (
                        <div key={l.id} className={l.role === "user" ? "flex justify-end" : "flex"}>
                          <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm ${l.role === "user" ? "bg-leaf-deep text-cream" : "bg-white text-foreground"}`}>{l.content}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {wa && (
                        <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-wa px-4 py-2 text-base font-semibold text-cream">
                          <MessageCircle className="h-5 w-5" /> Reply on WhatsApp
                        </a>
                      )}
                      {c.status !== "done" ? (
                        <button onClick={() => void setStatus(c.id, "done")} className="inline-flex items-center gap-2 rounded-xl border-2 border-border bg-white px-4 py-2 text-base font-semibold text-leaf-deep"><Check className="h-5 w-5" /> Mark done</button>
                      ) : (
                        <button onClick={() => void setStatus(c.id, "seen")} className="rounded-xl border-2 border-border bg-white px-4 py-2 text-base font-semibold text-leaf-deep">Back to board</button>
                      )}
                      <button onClick={() => void remove(c.id)} className="inline-flex items-center gap-2 rounded-xl border-2 border-border bg-white px-4 py-2 text-base font-semibold text-red-700"><Trash2 className="h-5 w-5" /> Delete</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
