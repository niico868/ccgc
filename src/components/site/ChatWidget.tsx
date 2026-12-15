import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check, Maximize2, MessageCircle, Minimize2, Pencil, Send, UserRound, X } from "lucide-react";
import { askAssistant } from "@/lib/chat.functions";
import { CHAT_LIMITS, type ChatTurn } from "@/lib/chat-knowledge";
import { useBasket } from "@/lib/basket";
import { waLink } from "@/lib/whatsapp";
import wa from "@/assets/whatsapp.png";
import { logChat, looksOrderRelevant, saveChatContact } from "@/lib/chat-board";

/** Fire this on window to open the chat from anywhere: { whatsapp: true } runs the "Chat on WhatsApp" flow. */
export const OPEN_CHAT_EVENT = "ccgc:open-chat";
export type OpenChatDetail = {
  whatsapp?: boolean;
  text?: string;
  /** A Christmas order request was just sent from the page: the chat confirms it and may offer WhatsApp. */
  orderPlaced?: { name: string; contact: string; summary: string };
};
export function openChat(detail: OpenChatDetail = {}) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT, { detail }));
}

type Msg = ChatTurn & { handoff?: boolean; local?: boolean };

type ChatState = {
  msgs: Msg[];
  /** The conversation has been about placing an order: the WhatsApp link may be offered. */
  orderRelevant: boolean;
  /** An order was chosen or Cathy must follow up: the name/contact box is shown. */
  askContact: boolean;
  /** The one-time "still there?" nudge has been used. */
  nudged: boolean;
  name: string;
  contact: string;
  contactSaved: boolean;
};

const STORAGE_KEY = "ccgc-chat-v2";
const GREETING: Msg = { role: "assistant", content: "Good day, how can I help?" };
/** One follow-up after 30 seconds of silence, never more. */
const NUDGE_AFTER_MS = 30_000;
const NUDGE: Msg = {
  role: "assistant",
  content: "Still there? I can help with the Christmas menu, prices, delivery or placing an order.",
  local: true,
};
const WA_GATE: Msg = {
  role: "assistant",
  content: "Happy to get you to Cathy! What would you like to order, or what can I help you with first?",
  local: true,
};
const FOLLOW_UP_PROMPT: Msg = {
  role: "assistant",
  content: "Cathy will get back to you. Add your name and WhatsApp number or email in the box above so she knows who to reply to.",
  local: true,
};
const SUGGESTIONS = [
  "What's on the Christmas menu?",
  "What comes in the Christmas Package?",
  "When is the last day to order?",
  "Do you deliver?",
];

const EMPTY: ChatState = {
  msgs: [GREETING],
  orderRelevant: false,
  askContact: false,
  nudged: false,
  name: "",
  contact: "",
  contactSaved: false,
};

function load(): ChatState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as ChatState) : null;
    return parsed && Array.isArray(parsed.msgs) && parsed.msgs.length ? { ...EMPTY, ...parsed } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function save(state: ChatState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, msgs: state.msgs.slice(-30) }));
  } catch {
    /* storage unavailable: chat still works for this page view */
  }
}

/** Turn bare URLs in the assistant's reply into links; site links open in the same tab. */
function linkify(text: string): ReactNode[] {
  const parts = text.split(/(https?:\/\/[^\s)]+[^\s).,!?])/g);
  return parts.map((part, i) => {
    if (!/^https?:\/\//.test(part)) return <span key={i}>{part}</span>;
    let href = part;
    let label = part.replace(/^https?:\/\/(www\.)?/, "");
    let external = true;
    try {
      const u = new URL(part);
      if (u.hostname.endsWith("cathyscleangreenclassics.com")) {
        href = u.pathname + u.search;
        label = u.pathname === "/" ? "our homepage" : u.pathname.slice(1);
        external = false;
      }
    } catch {
      /* leave as-is */
    }
    return (
      <a
        key={i}
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="font-semibold text-leaf underline underline-offset-2"
      >
        {label}
      </a>
    );
  });
}

/** Phone layout: the visible area (above the on-screen keyboard) and whether the keyboard is up. */
function useVisibleViewport(active: boolean) {
  const [vp, setVp] = useState<{ top: number; height: number; keyboard: boolean; phone: boolean } | null>(null);
  useEffect(() => {
    if (!active) return;
    let full = 0;
    const update = () => {
      const vv = window.visualViewport;
      const height = vv ? vv.height : window.innerHeight;
      const top = vv ? vv.offsetTop : 0;
      // The tallest height seen is the screen without a keyboard.
      full = Math.max(full, height, window.innerHeight * 0.5);
      const keyboard = height < full * 0.78;
      setVp({ top, height, keyboard, phone: window.innerWidth < 640 });
    };
    update();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [active]);
  return vp;
}

export function ChatWidget() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<ChatState>(EMPTY);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [contactError, setContactError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const vp = useVisibleViewport(open);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastActivity = useRef(Date.now());
  const { count } = useBasket();
  const { msgs, orderRelevant, askContact, nudged } = state;

  const patch = (p: Partial<ChatState>) => setState((s) => ({ ...s, ...p }));
  const addLocal = (m: Msg, extra: Partial<ChatState> = {}, flags: Parameters<typeof logChat>[1] = {}) => {
    setState((s) => ({ ...s, ...extra, msgs: [...s.msgs, m] }));
    void logChat([{ role: m.role, content: m.content }], flags);
  };

  useEffect(() => {
    setState(load());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) save(state);
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [state, busy, mounted]);

  useEffect(() => {
    if (!open) {
      setExpanded(false);
      return;
    }
    if (window.innerWidth >= 640) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Show the name/contact box by itself once it's needed.
  useEffect(() => {
    if (askContact && !state.contactSaved) setContactOpen(true);
  }, [askContact, state.contactSaved]);

  // 30 seconds of silence while the chat is open: ask once, then never again.
  useEffect(() => {
    if (!open || nudged || busy) return;
    lastActivity.current = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - lastActivity.current < NUDGE_AFTER_MS) return;
      clearInterval(timer);
      addLocal(NUDGE, { nudged: true });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, nudged, busy, msgs.length]);

  const recentQuestions = msgs
    .filter((m) => m.role === "user")
    .slice(-2)
    .map((m) => m.content);
  const waHref = waLink(
    recentQuestions.length
      ? `Hi Cathy! I was chatting on your website${state.name ? ` (I'm ${state.name})` : ""}. ${recentQuestions.join(" / ")}`
      : "Hi Cathy! I was chatting on your website.",
  );

  /** "Chat on WhatsApp": the link only opens for order-relevant chats; otherwise the bot asks first. */
  function onWhatsApp(e?: { preventDefault: () => void }) {
    lastActivity.current = Date.now();
    if (orderRelevant) {
      void logChat([], { handoff: true });
      return; // let the link open
    }
    e?.preventDefault();
    setOpen(true);
    addLocal(WA_GATE);
  }

  useEffect(() => {
    const onOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<OpenChatDetail>).detail ?? {};
      setOpen(true);
      if (detail.orderPlaced) {
        const { name, contact, summary } = detail.orderPlaced;
        setState((s) => ({
          ...s,
          name,
          contact,
          contactSaved: true,
          orderRelevant: true,
          askContact: true,
          msgs: [
            ...s.msgs,
            {
              role: "assistant",
              content: `Thank you, ${name.split(" ")[0] || "and Merry Christmas"}! Your order request is in:\n${summary}\n\nCathy will message you on WhatsApp to confirm the day, delivery and payment. Anything else I can help with?`,
              local: true,
            },
          ],
        }));
      } else if (detail.whatsapp) {
        if (orderRelevant) window.open(waHref, "_blank", "noopener,noreferrer");
        else onWhatsApp();
      } else if (detail.text) {
        void send(detail.text);
      }
    };
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  });

  async function send(text: string) {
    const content = text.trim().slice(0, CHAT_LIMITS.maxCharsPerMessage);
    if (!content || busy) return;
    lastActivity.current = Date.now();
    const userMsg: Msg = { role: "user", content };
    const next: Msg[] = [...msgs, userMsg];
    const intent = looksOrderRelevant(content);
    setState((s) => ({ ...s, msgs: next, orderRelevant: s.orderRelevant || intent }));
    setInput("");
    setBusy(true);
    let reply: Msg;
    let flags = { order: intent, follow_up: false, handoff: false };
    let wantContact = false;
    try {
      const history = next
        .filter((m, i) => !(i === 0 && m.role === "assistant") && !m.local)
        .map(({ role, content: c }) => ({ role, content: c }));
      const res = await askAssistant({ data: { messages: history } });
      reply = { role: "assistant", content: res.text, handoff: res.handoff };
      wantContact = res.contact;
      flags = { order: intent || res.order, follow_up: res.contact || res.handoff, handoff: res.handoff };
    } catch {
      reply = { role: "assistant", content: "I am unable to answer that at the moment, let me put you on to Cathy.", handoff: true };
      flags = { ...flags, follow_up: true, handoff: true };
    }
    setState((s) => ({
      ...s,
      msgs: [...s.msgs, reply],
      orderRelevant: s.orderRelevant || flags.order,
      askContact: s.askContact || wantContact,
    }));
    setBusy(false);
    lastActivity.current = Date.now();
    void logChat([userMsg, reply], flags);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  async function onSaveContact(e: FormEvent) {
    e.preventDefault();
    const name = state.name.trim();
    const contact = state.contact.trim();
    if (!name && !contact) {
      setContactError("Add a name or a contact, or close this box.");
      return;
    }
    setSavingContact(true);
    setContactError("");
    try {
      await saveChatContact(name, contact);
      patch({ contactSaved: true });
      setContactOpen(false);
    } catch {
      // Still keep it on this device; the chat goes on either way.
      setContactError("Couldn't save just now. Please try again in a moment.");
    } finally {
      setSavingContact(false);
    }
  }

  function leaveMessageForCathy() {
    lastActivity.current = Date.now();
    setContactOpen(true);
    if (!askContact) addLocal(FOLLOW_UP_PROMPT, { askContact: true }, { follow_up: true });
  }

  const showSuggestions = msgs.length === 1 && !busy;

  const phone = !!vp?.phone;
  // Phones: lock the page behind the chat; X gives the site back.
  useEffect(() => {
    if (!open || !phone) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, phone]);

  if (!mounted) return null;

  // Lift above the mobile checkout bar when the basket has items.
  const lift = count > 0 ? "bottom-24 md:bottom-5" : "bottom-4 sm:bottom-5";

  // Phone sizes: about half the screen, the full screen when expanded, and
  // exactly the space above the keyboard while typing.
  let phoneStyle: React.CSSProperties | undefined;
  const full = !!vp && (vp.keyboard || expanded);
  if (open && phone && vp) {
    const height = full ? vp.height : Math.round(vp.height * 0.55);
    phoneStyle = { top: vp.top + vp.height - height, height };
  }
  const textSize = phone ? "text-[13px]" : "text-sm";

  return (
    <>
      {open && phone && <div className="fixed inset-0 z-[60] bg-black/45" aria-hidden="true" />}
    <div className={phone && open ? "" : `fixed left-4 z-40 sm:left-5 ${lift}`}>
      {open && (
        <section
          role="dialog"
          aria-modal={phone ? true : undefined}
          aria-label="Chat with Cathy's website assistant"
          style={phoneStyle}
          className={
            phone
              ? `fixed inset-x-0 z-[61] flex flex-col overflow-hidden bg-cream shadow-soft ${full ? "" : "rounded-t-3xl"}`
              : `mb-3 flex flex-col overflow-hidden rounded-3xl border border-leaf-deep/15 bg-cream shadow-soft transition-[width,height] ${
                  expanded ? "h-[calc(100dvh-7rem)] w-[min(560px,calc(100vw-2rem))]" : "h-[min(600px,calc(100dvh-8rem))] w-[min(380px,calc(100vw-2rem))]"
                }`
          }
        >
          <header className={`flex items-center justify-between gap-2 bg-leaf-deep text-cream ${phone ? "px-4 py-2.5" : "px-5 py-4"}`}>
            <div className="min-w-0">
              <div className={`text-display leading-tight ${phone ? "text-base" : "text-lg"}`}>Ask Cathy's</div>
              <div className="text-[11px] text-cream/75">Usually answers in seconds</div>
            </div>
            <div className="flex items-center gap-1">
              {!(phone && vp?.keyboard) && (
                <button
                  type="button"
                  onClick={() => setExpanded((e) => !e)}
                  aria-label={expanded ? "Make the chat smaller" : "Make the chat full screen"}
                  className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-cream/15"
                >
                  {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="grid h-9 w-9 place-items-center rounded-full bg-cream/10 transition hover:bg-cream/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </header>

          {/* Name and contact live outside the chat bubbles, and are always optional. */}
          <div
            className={`border-b border-leaf-deep/10 px-4 py-2 text-xs ${askContact && !state.contactSaved ? "bg-[#FFF6D8]" : "bg-white"}`}
          >
            {contactOpen ? (
              <form onSubmit={onSaveContact} className="space-y-2 py-1" aria-label="Your name and contact">
                <p className="font-semibold text-leaf-deep">
                  {askContact ? "So Cathy can confirm with you:" : "Your name and contact (optional)"}
                </p>
                <div className="flex gap-2">
                  <input
                    value={state.name}
                    onChange={(e) => patch({ name: e.target.value, contactSaved: false })}
                    maxLength={80}
                    placeholder="Name"
                    aria-label="Your name"
                    autoComplete="name"
                    className="h-9 min-w-0 flex-1 rounded-full border border-border bg-cream px-3 text-sm outline-none focus:border-leaf"
                  />
                  <input
                    value={state.contact}
                    onChange={(e) => patch({ contact: e.target.value, contactSaved: false })}
                    maxLength={120}
                    placeholder="WhatsApp no. or email"
                    aria-label="Your WhatsApp number or email"
                    autoComplete="tel"
                    className="h-9 min-w-0 flex-[1.3] rounded-full border border-border bg-cream px-3 text-sm outline-none focus:border-leaf"
                  />
                </div>
                {contactError && <p className="text-[11px] text-red-700">{contactError}</p>}
                <div className="flex items-center justify-end gap-3">
                  <button type="button" onClick={() => setContactOpen(false)} className="font-semibold text-muted-foreground">
                    Not now
                  </button>
                  <button
                    type="submit"
                    disabled={savingContact}
                    className="rounded-full bg-leaf-deep px-4 py-1.5 font-semibold text-cream disabled:opacity-50"
                  >
                    {savingContact ? "Saving…" : "Save"}
                  </button>
                </div>
              </form>
            ) : state.contactSaved ? (
              <button type="button" onClick={() => setContactOpen(true)} className="flex w-full items-center gap-2 text-leaf-deep">
                <Check className="h-3.5 w-3.5" />
                <span className="truncate">
                  Chatting as {[state.name, state.contact].filter(Boolean).join(" · ")}
                </span>
                <Pencil className="ml-auto h-3.5 w-3.5 text-muted-foreground" />
              </button>
            ) : (
              <button type="button" onClick={() => setContactOpen(true)} className="flex w-full items-center gap-2 text-muted-foreground">
                <UserRound className="h-3.5 w-3.5" />
                <span>{askContact ? "Add your name and contact for Cathy" : "Add your name and contact (optional)"}</span>
              </button>
            )}
          </div>

          <div ref={listRef} className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3 py-3" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex flex-col items-start gap-2"}>
                <div
                  className={
                    m.role === "user"
                      ? `max-w-[85%] rounded-2xl rounded-br-md bg-leaf-deep px-3.5 py-2 ${textSize} text-cream`
                      : `max-w-[90%] whitespace-pre-line rounded-2xl rounded-bl-md bg-white px-3.5 py-2 ${textSize} text-foreground shadow-card`
                  }
                >
                  {m.role === "assistant" ? linkify(m.content) : m.content}
                </div>
                {m.handoff && i === msgs.length - 1 && (
                  orderRelevant ? (
                    <a
                      href={waHref}
                      onClick={() => onWhatsApp()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-leaf underline underline-offset-2"
                    >
                      Continue with Cathy on WhatsApp
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={leaveMessageForCathy}
                      className="text-xs font-semibold text-leaf underline underline-offset-2"
                    >
                      Leave a message for Cathy
                    </button>
                  )
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-card w-fit" aria-label="Typing">
                {[0, 150, 300].map((d) => (
                  <span
                    key={d}
                    className="h-2 w-2 animate-bounce rounded-full bg-leaf-soft"
                    style={{ animationDelay: `${d}ms` }}
                  />
                ))}
              </div>
            )}

            {showSuggestions && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="rounded-full border border-leaf-deep/20 bg-white px-3 py-1.5 text-xs font-medium text-leaf-deep transition hover:border-leaf-deep/50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={onSubmit} className="border-t border-leaf-deep/10 bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  lastActivity.current = Date.now();
                }}
                maxLength={CHAT_LIMITS.maxCharsPerMessage}
                placeholder="Type your question…"
                aria-label="Your question"
                className="h-10 min-w-0 flex-1 rounded-full border border-border bg-cream px-4 text-base outline-none focus:border-leaf sm:h-11 sm:text-sm"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-leaf-deep text-cream transition disabled:opacity-40 sm:h-11 sm:w-11"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[11px] text-muted-foreground">
              <span>AI assistant. Cathy confirms every order.</span>
              {/* WhatsApp only for serious, order-relevant chats. Cathy's number is never shown. */}
              {orderRelevant && (
                <a
                  href={waHref}
                  onClick={() => onWhatsApp()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-wa px-3 py-1 font-semibold text-cream"
                >
                  <img src={wa} alt="" className="h-3.5 w-3.5" />
                  Continue on WhatsApp
                </a>
              )}
            </div>
          </form>
        </section>
      )}

      {!(phone && open) && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? "Close chat" : "Chat with us"}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-leaf-deep px-5 text-sm font-semibold text-cream shadow-soft transition hover:brightness-110"
        >
          {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
          <span>{open ? "Close" : "Ask us"}</span>
        </button>
      )}
    </div>
    </>
  );
}
