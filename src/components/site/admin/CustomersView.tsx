import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Copy,
  Download,
  Mail,
  MessageCircle,
  RefreshCw,
  Search,
  Check,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  buildCustomers,
  customersToCsv,
  MESSAGE_TEMPLATES,
  personalize,
  SEGMENTS,
  ttDay,
  type Customer,
  type Segment,
  type StatsAttempt,
} from "@/lib/business-stats";
import { customerWaLink } from "@/lib/whatsapp";
import { downloadCsv } from "@/lib/orders-csv";
import { useBusinessData } from "./useBusinessData";
import { supabase } from "@/integrations/supabase/client";

const money = (n: number) => `$${n.toLocaleString("en-TT", { maximumFractionDigits: 0 })}`;

function dateLabel(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-TT", {
    timeZone: "America/Port_of_Spain",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Small stable id for a message, so "sent" ticks belong to that message only. */
function campaignId(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `ccgc.sent.${(h >>> 0).toString(36)}`;
}

function readSent(id: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(id) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function CustomersView({
  attempts,
  segment,
  onSegment,
}: {
  attempts: StatsAttempt[];
  segment: Segment;
  onSegment: (s: Segment) => void;
}) {
  const { orders, loading, reload } = useBusinessData();
  const customers = useMemo(() => buildCustomers(orders, attempts), [orders, attempts]);
  const [search, setSearch] = useState("");
  const [templateId, setTemplateId] = useState(
    () => MESSAGE_TEMPLATES.find((t) => t.segment === segment)?.id ?? "new_menu",
  );
  const template = MESSAGE_TEMPLATES.find((t) => t.id === templateId) ?? MESSAGE_TEMPLATES[0]!;
  const [message, setMessage] = useState(template.body);
  const [subject, setSubject] = useState(template.subject);
  const sentKey = campaignId(`${subject}\n${message}`);
  const [sent, setSent] = useState<Set<string>>(new Set());

  useEffect(() => {
    setSent(readSent(sentKey));
  }, [sentKey]);

  const pickTemplate = (id: string) => {
    const t = MESSAGE_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setTemplateId(id);
    setMessage(t.body);
    setSubject(t.subject);
  };
  const pickSegment = (s: Segment) => {
    onSegment(s);
    const t = MESSAGE_TEMPLATES.find((x) => x.segment === s);
    if (t) pickTemplate(t.id);
  };

  const markSent = (c: Customer) => {
    setSent((prev) => {
      const next = new Set(prev).add(c.key);
      try {
        localStorage.setItem(sentKey, JSON.stringify([...next]));
      } catch {
        /* private mode */
      }
      return next;
    });
  };
  const resetSent = () => {
    try {
      localStorage.removeItem(sentKey);
    } catch {
      /* ignore */
    }
    setSent(new Set());
  };

  const visible = useMemo(() => {
    const s = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        c.segments.includes(segment) &&
        (!s || `${c.name} ${c.phone ?? ""} ${c.email ?? ""}`.toLowerCase().includes(s)),
    );
  }, [customers, segment, search]);
  const withPhone = visible.filter((c) => customerWaLink(c.phone, "x"));
  const withEmail = visible.filter((c) => c.email);
  const nextUp = withPhone.find((c) => !sent.has(c.key));
  const [confirmEmail, setConfirmEmail] = useState(false);
  const [emailing, setEmailing] = useState(false);
  useEffect(() => {
    setConfirmEmail(false);
  }, [segment, message, subject]);

  const emailGroup = async () => {
    setEmailing(true);
    const recipients = withEmail.map((c) => ({ email: c.email, name: c.name }));
    const { data, error } = await supabase.rpc(
      "queue_email_campaign" as never,
      { _subject: subject, _body: message, _recipients: recipients } as never,
    );
    setEmailing(false);
    setConfirmEmail(false);
    if (error) {
      toast.error(
        /function|schema/i.test(error.message)
          ? "Email isn't set up yet. Run the email setup SQL first."
          : error.message,
      );
      return;
    }
    const r = data as unknown as { queued: number; skipped: number };
    toast.success(
      `${r.queued} emails are on their way (about 2 a minute).${r.skipped ? ` ${r.skipped} skipped: unsubscribed, not opted in to offers, or a bad address.` : ""} Track them in the Emails tab.`,
    );
  };

  const sendWhatsApp = (c: Customer) => {
    const url = customerWaLink(c.phone, personalize(message, c));
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
    markSent(c);
  };
  const emailUrl = (c: Customer) =>
    `mailto:${encodeURIComponent(c.email ?? "")}?subject=${encodeURIComponent(personalize(subject, c))}&body=${encodeURIComponent(personalize(message, c))}`;

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(withEmail.map((c) => c.email).join(", "));
      toast.success(
        `Copied ${withEmail.length} email addresses. Paste them into BCC so customers can't see each other.`,
      );
    } catch {
      toast.error("Could not copy. Please try again.");
    }
  };
  const exportCsv = () =>
    downloadCsv(`ccgc-customers-${segment}-${ttDay(new Date())}.csv`, customersToCsv(visible));

  if (loading)
    return (
      <p role="status" className="py-10 text-center text-lg text-brown">
        Loading customers…
      </p>
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display text-3xl text-leaf-deep">Customers & marketing</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportCsv} disabled={!visible.length}>
            <Download /> Download list
          </Button>
          <Button variant="outline" onClick={() => void reload()}>
            <RefreshCw /> Refresh
          </Button>
        </div>
      </div>
      <p className="text-brown">
        Built from orders and checkout attempts, matched by WhatsApp number then email. Only message
        people who'd expect to hear from you.
      </p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Customer groups">
        {SEGMENTS.map((s) => {
          const count = customers.filter((c) => c.segments.includes(s.id)).length;
          return (
            <button
              key={s.id}
              onClick={() => pickSegment(s.id)}
              title={s.help}
              className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold transition ${segment === s.id ? "border-leaf-deep bg-leaf-deep text-cream" : "border-border bg-white text-leaf-deep hover:bg-secondary"}`}
            >
              {s.label} <span className="opacity-75">({count})</span>
            </button>
          );
        })}
      </div>
      <p className="text-sm text-brown">{SEGMENTS.find((s) => s.id === segment)?.help}</p>

      <section className="rounded-2xl border-2 border-leaf-soft/50 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-leaf-deep">Write a message to this group</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-[220px_1fr]">
          <label className="text-sm font-semibold text-brown">
            Start from
            <select
              value={templateId}
              onChange={(e) => pickTemplate(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-border bg-white px-3 py-2 text-base text-leaf-deep"
            >
              {MESSAGE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-brown">
            Email subject
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full rounded-lg border-2 border-border px-3 py-2 text-base text-leaf-deep"
            />
          </label>
        </div>
        <label className="mt-3 block text-sm font-semibold text-brown">
          Message{" "}
          <span className="font-normal">({"{first_name}"} becomes each customer's first name)</span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={4}
            className="mt-1 w-full rounded-lg border-2 border-border px-3 py-2 text-base text-leaf-deep"
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={() => nextUp && sendWhatsApp(nextUp)} disabled={!nextUp}>
            <MessageCircle />{" "}
            {nextUp
              ? `WhatsApp next: ${nextUp.name}`
              : withPhone.length
                ? "Everyone here has been sent this"
                : "No WhatsApp numbers here"}
          </Button>
          {confirmEmail ? (
            <>
              <Button onClick={() => void emailGroup()} disabled={emailing}>
                <Mail /> {emailing ? "Queuing…" : `Yes, email ${withEmail.length} people`}
              </Button>
              <Button variant="ghost" onClick={() => setConfirmEmail(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              onClick={() => setConfirmEmail(true)}
              disabled={!withEmail.length}
            >
              <Mail /> Email this group ({withEmail.length})
            </Button>
          )}
          <Button variant="outline" onClick={() => void copyEmails()} disabled={!withEmail.length}>
            <Copy /> Copy emails
          </Button>
          {sent.size > 0 && (
            <Button variant="ghost" onClick={resetSent}>
              <RotateCcw /> Clear sent ticks
            </Button>
          )}
          <span className="text-sm text-brown">
            {withPhone.filter((c) => sent.has(c.key)).length} of {withPhone.length} sent on WhatsApp
          </span>
        </div>
        <p className="mt-2 text-xs text-brown">
          WhatsApp opens with the message filled in; you press Send there. Ticks are saved on this
          device for this exact message. "Email this group" sends from your own address through
          Resend, with an unsubscribe link, and skips anyone who unsubscribed or hasn't agreed to
          offers.
        </p>
      </section>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brown" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, number or email"
          aria-label="Search customers"
          className="w-full rounded-xl border-2 border-border bg-white py-3 pl-10 pr-3 text-base"
        />
      </div>

      {visible.length === 0 ? (
        <p className="text-brown">No customers in this group yet.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((c) => {
            const wa = customerWaLink(c.phone, personalize(message, c));
            const done = sent.has(c.key);
            return (
              <li
                key={c.key}
                className={`rounded-2xl border-2 bg-white p-4 ${done ? "border-leaf-soft/60 opacity-80" : "border-border"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-lg font-bold text-leaf-deep">
                      {c.name}
                      {done && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-leaf-deep">
                          <Check className="h-3 w-3" /> sent
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-brown">
                      {c.phone ?? "No valid WhatsApp"}
                      {c.email ? ` · ${c.email}` : ""}
                    </div>
                    <div className="mt-1 text-sm text-brown">
                      {c.orders
                        ? `${c.orders} ${c.orders === 1 ? "order" : "orders"} · ${money(c.spent)} spent · last order ${dateLabel(c.lastOrder)}`
                        : "No orders yet"}
                      {c.unfinishedAt && (
                        <span className="ml-1 font-semibold text-coral">
                          · unfinished checkout {dateLabel(c.unfinishedAt)}
                          {c.unfinishedTotal ? ` (${money(c.unfinishedTotal)})` : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {wa && (
                      <Button size="sm" onClick={() => sendWhatsApp(c)}>
                        <MessageCircle /> WhatsApp
                      </Button>
                    )}
                    {c.email && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={emailUrl(c)} onClick={() => markSent(c)}>
                          <Mail /> Email
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
