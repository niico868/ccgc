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
  UserPlus,
  Trash2,
  UserX,
  UserRound,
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
import { customerWaLink, normalizePhone, PHONE_ERROR } from "@/lib/whatsapp";
import { downloadCsv } from "@/lib/orders-csv";
import { useBusinessData, useCustomerContacts } from "./useBusinessData";
import { useCustomerProfiles } from "./useCustomerProfiles";
import { BulkBar } from "./BulkBar";
import { supabase } from "@/integrations/supabase/client";

// customer_contacts comes from customer-management-setup.sql and is not in the generated types yet.
const contactsTable = () =>
  (supabase as unknown as { from: (t: string) => any }).from("customer_contacts"); // eslint-disable-line @typescript-eslint/no-explicit-any

const SOURCE_LABEL: Record<string, string> = {
  account: "Has account",
  old_site: "Old site",
  manual: "Added by you",
};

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
  onOpenProfile,
}: {
  attempts: StatsAttempt[];
  segment: Segment;
  onSegment: (s: Segment) => void;
  onOpenProfile: (key: string) => void;
}) {
  const { orders, loading, reload } = useBusinessData();
  const { extras, consent, contactsReady, reloadContacts } = useCustomerContacts();
  const everyone = useMemo(
    () => buildCustomers(orders, attempts, new Date(), extras, consent),
    [orders, attempts, extras, consent],
  );
  const { profiles, profilesReady, setHidden } = useCustomerProfiles();
  const [showRemoved, setShowRemoved] = useState(false);
  const removed = useMemo(
    () => everyone.filter((c) => profiles[c.key]?.hidden),
    [everyone, profiles],
  );
  // People taken off the list stay out of every group (and every message) until restored.
  const customers = useMemo(
    () => everyone.filter((c) => !profiles[c.key]?.hidden),
    [everyone, profiles],
  );
  const [adding, setAdding] = useState(false);
  const [newContact, setNewContact] = useState({ name: "", phone: "", email: "", note: "" });
  const [savingContact, setSavingContact] = useState(false);

  const addContact = async () => {
    const name = newContact.name.trim();
    const phone = normalizePhone(newContact.phone);
    const email = newContact.email.trim().toLowerCase();
    if (!name) return toast.error("Please add a name.");
    if (newContact.phone.trim() && !phone) return toast.error(PHONE_ERROR);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      return toast.error("Please check the email address.");
    if (!phone && !email)
      return toast.error("Add a WhatsApp number or an email so you can reach them.");
    setSavingContact(true);
    const { error } = await contactsTable().insert({
      name,
      phone,
      email: email || null,
      note: newContact.note.trim() || null,
      source: "manual",
    });
    setSavingContact(false);
    if (error) {
      toast.error(
        /relation|schema|exist/i.test(error.message)
          ? "Run customer-management-setup.sql in Supabase first."
          : "Could not save. Please try again.",
      );
      return;
    }
    toast.success(`${name} added.`);
    setNewContact({ name: "", phone: "", email: "", note: "" });
    setAdding(false);
    await reloadContacts();
  };

  const removeManual = async (c: Customer) => {
    const { error } = await contactsTable().delete().in("id", c.manualIds);
    if (error) return toast.error("Could not remove. Please try again.");
    toast.success(`Removed ${c.name} from the people you added. Any orders stay.`);
    await reloadContacts();
  };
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
    setShowRemoved(false);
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
    return (showRemoved ? removed : customers).filter(
      (c) =>
        (showRemoved || c.segments.includes(segment)) &&
        (!s || `${c.name} ${c.phone ?? ""} ${c.email ?? ""}`.toLowerCase().includes(s)),
    );
  }, [customers, removed, showRemoved, segment, search]);
  // Ticked customers, if any, are the audience; otherwise the whole group on screen.
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const pickedList = useMemo(() => everyone.filter((c) => picked.has(c.key)), [everyone, picked]);
  const [busy, setBusy] = useState(false);
  const hideOrRestore = async (hidden: boolean) => {
    setBusy(true);
    const ok = await setHidden(
      pickedList.map((c) => ({ key: c.key, name: c.name })),
      hidden,
    );
    setBusy(false);
    if (!ok) return;
    toast.success(
      hidden
        ? `${pickedList.length} taken off your customer list. Their orders are kept. Find them under "Removed".`
        : `${pickedList.length} back on your customer list.`,
    );
    setPicked(new Set());
  };
  const downloadPicked = () =>
    downloadCsv(`ccgc-customers-selected-${ttDay(new Date())}.csv`, customersToCsv(pickedList));
  const targets = picked.size ? pickedList : visible;
  const togglePick = (key: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const allVisiblePicked = visible.length > 0 && visible.every((c) => picked.has(c.key));
  const toggleAllVisible = () =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (allVisiblePicked) visible.forEach((c) => next.delete(c.key));
      else visible.forEach((c) => next.add(c.key));
      return next;
    });
  const withPhone = targets.filter((c) => customerWaLink(c.phone, "x"));
  const withEmail = targets.filter((c) => c.email);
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
    downloadCsv(`ccgc-customers-${segment}-${ttDay(new Date())}.csv`, customersToCsv(targets));

  if (loading)
    return (
      <p role="status" className="py-10 text-center text-lg text-brown">
        Loading customers…
      </p>
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display text-3xl text-leaf-deep">Customers & outreach</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportCsv} disabled={!targets.length}>
            <Download /> Download list
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              void reload();
              void reloadContacts();
            }}
          >
            <RefreshCw /> Refresh
          </Button>
        </div>
      </div>
      <p className="text-brown">
        Built from orders, checkouts, website accounts, the old site and people you add, matched by
        WhatsApp number then email. Only message people who'd expect to hear from you.
      </p>

      {!contactsReady && (
        <p className="rounded-xl border-2 border-coral/50 bg-white p-3 text-sm text-brown">
          Signed-up accounts and past customers from the old site aren't showing yet. Run{" "}
          <b>customer-management-setup.sql</b> in the Supabase SQL Editor, then press Refresh.
        </p>
      )}

      {adding ? (
        <section className="rounded-2xl border-2 border-leaf-soft/50 bg-white p-5">
          <h2 className="text-xl font-bold text-leaf-deep">Add a customer</h2>
          <p className="text-sm text-brown">
            For people who order by WhatsApp, phone or in person.
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {(["name", "phone", "email", "note"] as const).map((k) => (
              <label key={k} className="block text-sm font-semibold text-brown">
                {
                  {
                    name: "Name",
                    phone: "WhatsApp number",
                    email: "Email (optional)",
                    note: "Note (optional)",
                  }[k]
                }
                <input
                  value={newContact[k]}
                  onChange={(e) => setNewContact((v) => ({ ...v, [k]: e.target.value }))}
                  placeholder={
                    k === "phone" ? "e.g. 4884248" : k === "note" ? "e.g. likes the beet juice" : ""
                  }
                  className="mt-1 w-full rounded-lg border-2 border-border px-3 py-2 text-base text-leaf-deep"
                />
              </label>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => void addContact()} disabled={savingContact}>
              <UserPlus /> {savingContact ? "Saving…" : "Save customer"}
            </Button>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </section>
      ) : (
        <Button variant="outline" onClick={() => setAdding(true)}>
          <UserPlus /> Add a customer
        </Button>
      )}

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
        {removed.length > 0 && (
          <button
            onClick={() => {
              setShowRemoved(true);
              setPicked(new Set());
            }}
            title="People you took off the list. Their orders are kept."
            className={`rounded-full border-2 px-4 py-1.5 text-sm font-semibold transition ${showRemoved ? "border-coral bg-coral text-white" : "border-dashed border-coral/60 bg-white text-coral hover:bg-coral/10"}`}
          >
            Removed <span className="opacity-75">({removed.length})</span>
          </button>
        )}
      </div>
      <p className="text-sm text-brown">
        {showRemoved
          ? 'People you took off the list. They get no messages. Their orders are kept. Select them and press "Put back" to restore.'
          : SEGMENTS.find((s) => s.id === segment)?.help}
      </p>
      {!profilesReady && (
        <p className="rounded-xl border-2 border-coral/50 bg-white p-3 text-sm text-brown">
          To remove people from the list or save notes on their profile, run{" "}
          <b>customer-profiles-setup.sql</b> in the Supabase SQL Editor.
        </p>
      )}

      <section className="rounded-2xl border-2 border-leaf-soft/50 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-leaf-deep">
          {picked.size
            ? `Write a message to ${picked.size} selected`
            : "Write a message to this group"}
        </h2>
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

      {visible.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-leaf-deep">
            <input
              type="checkbox"
              checked={allVisiblePicked}
              onChange={toggleAllVisible}
              className="h-4 w-4 accent-[var(--leaf-deep)]"
            />
            Select all {visible.length} shown
          </label>
          {picked.size > 0 && (
            <span className="text-brown">
              Messages and emails above go to the selected people only.
            </span>
          )}
        </div>
      )}
      <BulkBar
        count={picked.size}
        noun="customer"
        busy={busy}
        onClear={() => setPicked(new Set())}
        actions={[
          { label: "Download", icon: <Download />, onRun: downloadPicked },
          ...(showRemoved
            ? [
                {
                  label: "Put back on list",
                  icon: <RotateCcw />,
                  onRun: () => hideOrRestore(false),
                },
              ]
            : [
                {
                  label: "Remove from list",
                  icon: <UserX />,
                  onRun: () => hideOrRestore(true),
                  danger: `Take ${picked.size} off your customer list? They won't get messages. Their orders are kept and you can put them back.`,
                },
              ]),
        ]}
      />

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
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={picked.has(c.key)}
                      onChange={() => togglePick(c.key)}
                      aria-label={`Select ${c.name}`}
                      className="mt-1.5 h-5 w-5 shrink-0 accent-[var(--leaf-deep)]"
                    />
                    <div>
                      <div className="text-lg font-bold text-leaf-deep">
                        <button
                          onClick={() => onOpenProfile(c.key)}
                          title="Open profile"
                          className="inline-flex items-center gap-1 text-left underline decoration-leaf-soft decoration-2 underline-offset-4 hover:decoration-leaf-deep"
                        >
                          {c.name}
                        </button>
                        {c.sources
                          .filter((x) => x !== "order")
                          .map((x) => (
                            <span
                              key={x}
                              className="ml-2 rounded-full border border-border px-2 py-0.5 text-xs font-semibold text-brown"
                            >
                              {SOURCE_LABEL[x]}
                            </span>
                          ))}
                        {c.optIn && (
                          <span className="ml-2 rounded-full bg-leaf-soft/20 px-2 py-0.5 text-xs font-semibold text-leaf-deep">
                            Agreed to offers
                          </span>
                        )}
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
                      {c.notes.length > 0 && (
                        <div className="mt-1 text-sm italic text-brown">
                          Note: {c.notes.join(" · ")}
                        </div>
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
                    <Button size="sm" variant="outline" onClick={() => onOpenProfile(c.key)}>
                      <UserRound /> Profile
                    </Button>
                    {c.manualIds.length > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void removeManual(c)}
                        aria-label={`Remove ${c.name}`}
                      >
                        <Trash2 />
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
