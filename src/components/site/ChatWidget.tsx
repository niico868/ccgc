import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Check, MessageCircle, Pencil, Send, ShoppingBasket, UserRound, X } from "lucide-react";
import { askAssistant } from "@/lib/chat.functions";
import { Confetti } from "./Confetti";
import { CHAT_LIMITS, splitOptions, type ChatTurn } from "@/lib/chat-knowledge";
import { useBasket } from "@/lib/basket";
import { waLink } from "@/lib/whatsapp";
import wa from "@/assets/whatsapp.png";
import logoAsset from "@/assets/ccgc-nav-logo.png.asset.json";
import { logChat, looksOrderRelevant, saveChatContact } from "@/lib/chat-board";

/** Fire this on window to open the chat from anywhere: { whatsapp: true } runs the "Chat on WhatsApp" flow. */
export const OPEN_CHAT_EVENT = "ccgc:open-chat";
export function openChat(detail: { whatsapp?: boolean; text?: string } = {}) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(OPEN_CHAT_EVENT, { detail }));
}

/** confirmed marks the "order sent" card shown after an order's contact is saved. */
type Msg = ChatTurn & { handoff?: boolean; local?: boolean; confirmed?: boolean };

type ChatState = {
  msgs: Msg[];
  /** The conversation has been about placing an order: the WhatsApp link may be offered. */
  orderRelevant: boolean;
  /** An order was chosen or Cathy must follow up: the name/contact box is shown. */
  askContact: boolean;
  /** The one-time "still there?" nudge has been used. */
  nudged: boolean;
  /** Replies in a row that failed to come back; the second one offers Cathy. */
  failures: number;
  name: string;
  contact: string;
  contactSaved: boolean;
};

const STORAGE_KEY = "ccgc-chat-v3";
const GREETING: Msg = {
  role: "assistant",
  content:
    "Good day! I'm Cathy's assistant. I can take your Christmas treat order right here, or answer questions about the menu, prices and delivery. What would you like to do?\n[OPTIONS: Order Christmas treats | Christmas Lunch | See the menu | Delivery and pickup]",
};
/** One follow-up after 30 seconds of silence, never more. */
const NUDGE_AFTER_MS = 30_000;
const NUDGE: Msg = {
  role: "assistant",
  content: "Still there? Tap one of these or type your question.\n[OPTIONS: Christmas menu | Christmas Package | Last day to order | Delivery]",
  local: true,
};
const WA_GATE: Msg = {
  role: "assistant",
  content: "Happy to get you to Cathy! What would you like to order, or what can I help you with first?\n[OPTIONS: Christmas Package | Christmas treats | Christmas Lunch | Something else]",
  local: true,
};
const FOLLOW_UP_PROMPT: Msg = {
  role: "assistant",
  content: "Cathy will get back to you. Add your name and WhatsApp number or email in the box below so she knows who to reply to.",
  local: true,
};
const RETRY_TEXT = "Sorry, I missed that one. Could you send it again, maybe in other words?";
const GIVE_UP_TEXT = "I'm having trouble answering right now. You can try again, or leave your question for Cathy and she'll get back to you.";

const EMPTY: ChatState = {
  msgs: [GREETING],
  orderRelevant: false,
  askContact: false,
  nudged: false,
  failures: 0,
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
        href = u.pathname + u.search + u.hash;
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

/**
 * The part of the screen the visitor can actually see. When the phone keyboard opens,
 * this shrinks to the space above it, so the chat sits in that space instead of behind it.
 */
function useVisibleViewport(active: boolean) {
  const [box, setBox] = useState<{ height: number; top: number; keyboard: boolean } | null>(null);
  const tallest = useRef(0);
  useEffect(() => {
    if (!active) return;
    const vv = window.visualViewport;
    const update = () => {
      const height = vv ? vv.height : window.innerHeight;
      tallest.current = Math.max(tallest.current, height, window.innerHeight);
      setBox({ height, top: vv ? vv.offsetTop : 0, keyboard: height < tallest.current * 0.75 });
    };
    update();
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [active]);
  return box;
}

/** Phones and tablets get the full-screen chat; wide screens keep the floating panel. */
function useFullScreen() {
  const [full, setFull] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const update = () => setFull(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return full;
}

/** Tap-to-choose answers under a question. Several questions in one message are answered together. */
function OptionGroups({ content, live, onSend }: { content: string; live: boolean; onSend: (text: string) => void }) {
  const parts = splitOptions(content);
  const groups = parts.flatMap((p) => (p.kind === "options" ? [p] : []));
  const [picks, setPicks] = useState<Record<number, string>>({});
  const several = groups.length > 1;
  let g = -1;

  const sendPicks = () => {
    const text = groups
      .map((grp, i) => (picks[i] ? `${grp.question ? `${grp.question}: ` : ""}${picks[i]}` : ""))
      .filter(Boolean)
      .join(". ");
    if (text) onSend(text);
  };

  return (
    <>
      {parts.map((part, i) => {
        if (part.kind === "text") {
          return part.text ? (
            <div key={i} className="whitespace-pre-line">
              {linkify(part.text)}
            </div>
          ) : null;
        }
        g += 1;
        const idx = g;
        return (
          <div key={i} className="my-2 flex flex-wrap gap-1.5" role="group" aria-label={part.question || "Choices"}>
            {part.options.map((opt) => {
              const chosen = picks[idx] === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={!live}
                  onClick={() => (several ? setPicks((p) => ({ ...p, [idx]: opt })) : onSend(opt))}
                  aria-pressed={several ? chosen : undefined}
                  className={`min-h-9 rounded-full border px-3.5 py-1.5 text-left text-[0.95em] font-semibold transition active:scale-95 disabled:cursor-default disabled:opacity-50 ${
                    chosen ? "border-leaf-deep bg-leaf-deep text-cream" : "border-leaf-deep/30 bg-cream text-leaf-deep hover:border-leaf-deep"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        );
      })}
      {several && live && (
        <button
          type="button"
          onClick={sendPicks}
          disabled={!Object.keys(picks).length}
          className="mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-leaf-deep px-5 text-sm font-bold text-cream disabled:opacity-40"
        >
          <Send className="h-4 w-4" /> Send my answers
        </button>
      )}
    </>
  );
}

/** Animated confirmation: a gold ring draws, the tick pops in, then the words rise. */
function OrderSentCard({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3">
      <svg viewBox="0 0 52 52" className="order-sent mt-0.5 h-12 w-12 shrink-0" aria-hidden="true">
        <circle className="order-sent-ring" cx="26" cy="26" r="23" fill="#1F5A35" stroke="#C9A23A" strokeWidth="3" />
        <path className="order-sent-tick" d="M15 27 l7 7 l15 -16" fill="none" stroke="#FFF8EA" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="order-sent-text min-w-0">
        <div className="text-display text-lg leading-tight text-leaf-deep">Order sent!</div>
        <p className="mt-0.5 whitespace-pre-line">{text}</p>
      </div>
    </div>
  );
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
  const [celebrate, setCelebrate] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastActivity = useRef(Date.now());
  const { count } = useBasket();
  const full = useFullScreen();
  const view = useVisibleViewport(open && full);
  const keyboard = !!view?.keyboard;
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
  }, [state, mounted]);

  // Keep the newest message in view, also when the keyboard opens and the chat gets shorter.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [state.msgs.length, busy, contactOpen, open, view?.height]);

  useEffect(() => {
    if (!open) return;
    // On a computer, put the cursor in the box. On a phone, wait for a tap so the keyboard
    // doesn't cover the messages straight away.
    if (!full) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, full]);

  // Full-screen chat: the page behind it stays still.
  useEffect(() => {
    if (!open || !full) return;
    const html = document.documentElement;
    const before = [html.style.overflow, document.body.style.overflow];
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      html.style.overflow = before[0];
      document.body.style.overflow = before[1];
    };
  }, [open, full]);

  // Show the name/contact box by itself once it's needed.
  useEffect(() => {
    if (askContact && !state.contactSaved) setContactOpen(true);
  }, [askContact, state.contactSaved]);

  // 30 seconds of silence while the chat is open: ask once, then never again.
  useEffect(() => {
    if (!open || nudged || busy || msgs.length < 2) return;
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
      const detail = (ev as CustomEvent<{ whatsapp?: boolean; text?: string }>).detail ?? {};
      setOpen(true);
      if (detail.whatsapp) {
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
    let failed = false;
    try {
      const history = next
        .filter((m, i) => !(i === 0 && m.role === "assistant") && !m.local)
        .map(({ role, content: c }) => ({ role, content: c }));
      const res = await askAssistant({ data: { messages: history } });
      failed = !!res.failed;
      reply = { role: "assistant", content: res.text, handoff: res.handoff };
      wantContact = res.contact;
      flags = { order: intent || res.order, follow_up: res.contact || res.handoff, handoff: res.handoff };
    } catch {
      failed = true;
      reply = { role: "assistant", content: RETRY_TEXT };
    }
    // A reply that doesn't come back asks the visitor to try again; only a second one in a row offers Cathy.
    const failures = failed ? state.failures + 1 : 0;
    if (failed && failures >= 2) {
      reply = { role: "assistant", content: GIVE_UP_TEXT, handoff: true };
      flags = { ...flags, follow_up: true, handoff: true };
    }
    setState((s) => ({
      ...s,
      msgs: [...s.msgs, reply],
      failures,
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
      setContactError("Add a name or a contact, or tap Not now.");
      return;
    }
    setSavingContact(true);
    setContactError("");
    try {
      await saveChatContact(name, contact);
      patch({ contactSaved: true });
      setContactOpen(false);
      if (orderRelevant) {
        // An order: show the animated "sent to Cathy" card, with a short confetti burst.
        addLocal({
          role: "assistant",
          content: `Order sent to Cathy${name ? `, ${name}` : ""}! She will reach out on WhatsApp to confirm your order, the time and payment. Anything else I can help with?`,
          local: true,
          confirmed: true,
        });
        setCelebrate(true);
      } else {
        addLocal({
          role: "assistant",
          content: `Thank you${name ? `, ${name}` : ""}! Cathy will reach out to confirm. Anything else I can help with?`,
          local: true,
        });
      }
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

  if (!mounted) return null;

  const lastAssistant = msgs.map((m) => m.role).lastIndexOf("assistant");
  // Lift above the mobile checkout bar when the basket has items.
  const lift = count > 0 ? "bottom-24 md:bottom-5" : "bottom-4 sm:bottom-5";
  const textSize = full ? (keyboard ? "text-[13.5px]" : "text-[15px]") : "text-sm";
  const chip = "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-leaf-deep/25 bg-cream px-3 py-1.5 font-semibold text-leaf-deep";

  return (
    <>
      {open && (
        <section
          role="dialog"
          aria-modal={full}
          aria-label="Ask Cathy's assistant"
          style={full && view ? { top: view.top, height: view.height } : undefined}
          className={
            full
              ? "fixed inset-x-0 top-0 z-[80] flex h-[100dvh] w-full flex-col overflow-hidden overscroll-contain bg-cream"
              : "fixed bottom-5 left-5 z-[80] flex h-[min(640px,calc(100dvh-6rem))] w-[400px] flex-col overflow-hidden rounded-3xl border border-leaf-deep/15 bg-cream shadow-soft"
          }
        >
          <header
            className={`flex shrink-0 items-center gap-3 bg-leaf-deep text-cream ${keyboard ? "px-3 py-2" : "px-4 py-3"} ${full && !keyboard ? "pt-[max(0.75rem,env(safe-area-inset-top))]" : ""}`}
          >
            <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-white ${keyboard ? "h-9 w-9" : "h-11 w-11"}`}>
              <img src={logoAsset.url} alt="Cathy's Clean Green Classics" className="h-[85%] w-[85%] object-contain" />
            </span>
            <div className="min-w-0 flex-1">
              <div className={`text-display leading-tight ${keyboard ? "text-base" : "text-lg"}`}>Ask Cathy's assistant</div>
              {!keyboard && <div className="text-xs text-cream/75">Usually answers in seconds</div>}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brown text-white shadow-md ring-2 ring-white/70 transition hover:brightness-110 active:scale-95"
            >
              <X className="h-6 w-6" strokeWidth={2.75} />
            </button>
          </header>

          {celebrate && <Confetti pieces={36} duration={3800} above />}
          <div
            ref={listRef}
            className={`min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 ${textSize}`}
            aria-live="polite"
          >
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex flex-col items-start gap-1.5"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-leaf-deep px-4 py-2.5 text-cream"
                      : "max-w-[92%] rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-foreground shadow-card"
                  }
                >
                  {m.confirmed ? (
                    <OrderSentCard text={m.content} />
                  ) : m.role === "assistant" ? (
                    <OptionGroups content={m.content} live={i === lastAssistant && !busy} onSend={(t) => void send(t)} />
                  ) : (
                    m.content
                  )}
                </div>
                {m.handoff && i === msgs.length - 1 && (
                  orderRelevant ? (
                    <a
                      href={waHref}
                      onClick={() => onWhatsApp()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-wa px-3.5 py-1.5 text-xs font-semibold text-cream"
                    >
                      <img src={wa} alt="" className="h-3.5 w-3.5" /> Continue with Cathy on WhatsApp
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={leaveMessageForCathy}
                      className="rounded-full border border-leaf-deep/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-leaf-deep"
                    >
                      Leave a message for Cathy
                    </button>
                  )
                )}
              </div>
            ))}

            {busy && (
              <div className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-card" aria-label="Typing">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-leaf-soft" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            )}

            {/* Name and contact: a message at the bottom of the chat, always optional. */}
            {contactOpen && (
              <form
                onSubmit={onSaveContact}
                aria-label="Your name and contact"
                className={`max-w-[92%] space-y-2 rounded-2xl rounded-bl-md border-2 p-3 shadow-card ${askContact ? "border-[#C9A23A] bg-[#FFF6D8]" : "border-leaf-deep/10 bg-white"}`}
              >
                <p className="font-semibold text-leaf-deep">
                  {askContact ? "So Cathy can confirm with you, add your name and WhatsApp number or email:" : "Your name and contact (optional)"}
                </p>
                <input
                  value={state.name}
                  onChange={(e) => patch({ name: e.target.value, contactSaved: false })}
                  maxLength={80}
                  placeholder="Your name"
                  aria-label="Your name"
                  autoComplete="name"
                  className="h-11 w-full rounded-xl border border-border bg-cream px-3 outline-none focus:border-leaf"
                />
                <input
                  value={state.contact}
                  onChange={(e) => patch({ contact: e.target.value, contactSaved: false })}
                  maxLength={120}
                  placeholder="WhatsApp number or email"
                  aria-label="Your WhatsApp number or email"
                  autoComplete="tel"
                  className="h-11 w-full rounded-xl border border-border bg-cream px-3 outline-none focus:border-leaf"
                />
                {contactError && <p className="text-xs text-red-700">{contactError}</p>}
                <div className="flex items-center justify-end gap-3 pt-1">
                  <button type="button" onClick={() => setContactOpen(false)} className="text-sm font-semibold text-muted-foreground">
                    Not now
                  </button>
                  <button type="submit" disabled={savingContact} className="h-10 rounded-full bg-leaf-deep px-5 text-sm font-bold text-cream disabled:opacity-50">
                    {savingContact ? "Saving…" : "Send to Cathy"}
                  </button>
                </div>
              </form>
            )}
          </div>

          <form
            onSubmit={onSubmit}
            className={`shrink-0 border-t border-leaf-deep/10 bg-white px-3 pt-2 ${full && !keyboard ? "pb-[max(0.5rem,env(safe-area-inset-bottom))]" : "pb-2"}`}
          >
            {!keyboard && (
              <div className="mb-2 flex items-center gap-2 overflow-x-auto pb-0.5 text-xs [scrollbar-width:none]">
                <Link to="/salads" onClick={() => setOpen(false)} className={chip}>
                  <ShoppingBasket className="h-3.5 w-3.5" /> Use the order page
                </Link>
                <button type="button" onClick={() => setContactOpen(true)} className={chip}>
                  {state.contactSaved ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> {state.name || "Your details"} <Pencil className="h-3 w-3 text-muted-foreground" />
                    </>
                  ) : (
                    <>
                      <UserRound className="h-3.5 w-3.5" /> Add your name
                    </>
                  )}
                </button>
                <a
                  href={orderRelevant ? waHref : "#"}
                  onClick={onWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-wa px-3 py-1.5 font-semibold text-cream"
                >
                  <img src={wa} alt="" className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  lastActivity.current = Date.now();
                }}
                maxLength={CHAT_LIMITS.maxCharsPerMessage}
                placeholder="Type your message…"
                aria-label="Your message"
                enterKeyHint="send"
                className="h-11 min-w-0 flex-1 rounded-full border border-border bg-cream px-4 text-sm outline-none focus:border-leaf"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-leaf-deep text-cream transition disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            {!keyboard && <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">AI assistant. Cathy confirms every order.</p>}
          </form>
        </section>
      )}

      {/* The launcher hides while the chat is open; the X closes it. */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-label="Chat with us"
          className={`fixed left-4 z-40 inline-flex h-12 items-center gap-2 rounded-full bg-leaf-deep px-5 text-sm font-semibold text-cream shadow-soft transition hover:brightness-110 sm:left-5 ${lift}`}
        >
          <MessageCircle className="h-5 w-5" />
          <span>Ask us</span>
        </button>
      )}
    </>
  );
}
