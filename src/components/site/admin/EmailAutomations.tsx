import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { RefreshCw, Send, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export type MarketingSettings = {
  from_address: string;
  reply_to: string;
  daily_limit: number;
  marketing_requires_opt_in: boolean;
  auto_thank_you: boolean;
  thank_you_delay_minutes: number;
  thank_you_subject: string;
  thank_you_body: string;
  auto_unfinished: boolean;
  unfinished_delay_hours: number;
  unfinished_subject: string;
  unfinished_body: string;
  auto_winback: boolean;
  winback_days: number;
  winback_subject: string;
  winback_body: string;
};

type Status = {
  has_key: boolean;
  scheduler_on: boolean;
  sent_24h: number;
  queued: number;
  failed_7d: number;
  unsubscribed: number;
};
type OutboxRow = {
  id: string;
  kind: string;
  to_email: string;
  subject: string;
  status: string;
  error: string | null;
  created_at: string;
  sent_at: string | null;
};

const KIND_LABEL: Record<string, string> = {
  thank_you: "Thank you",
  unfinished: "Unfinished checkout",
  winback: "We miss you",
  campaign: "Group email",
  test: "Test",
};

// These tables come from email-marketing-setup.sql and are not in the generated types yet.
const db = supabase as unknown as {
  from: (t: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  rpc: (
    f: string,
    args?: Record<string, unknown>,
  ) => Promise<{ data: any; error: { message: string } | null }>; // eslint-disable-line @typescript-eslint/no-explicit-any
};

export function EmailAutomations({ adminEmail }: { adminEmail: string }) {
  const [settings, setSettings] = useState<MarketingSettings | null>(null);
  const [saved, setSaved] = useState<MarketingSettings | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [outbox, setOutbox] = useState<OutboxRow[]>([]);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testTo, setTestTo] = useState(adminEmail);

  const load = useCallback(async () => {
    const [s, st, ob] = await Promise.all([
      db.from("marketing_settings").select("*").eq("id", 1).maybeSingle(),
      db.rpc("email_setup_status"),
      db
        .from("email_outbox")
        .select("id,kind,to_email,subject,status,error,created_at,sent_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (s.error || !s.data) {
      setMissing(true);
      return;
    }
    setMissing(false);
    setSettings(s.data);
    setSaved(s.data);
    if (!st.error) setStatus(st.data as Status);
    if (!ob.error) setOutbox(ob.data ?? []);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const patch = (p: Partial<MarketingSettings>) => setSettings((s) => (s ? { ...s, ...p } : s));
  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);

  const save = async (override?: Partial<MarketingSettings>) => {
    if (!settings) return;
    const merged = { ...settings, ...override };
    const keys: (keyof MarketingSettings)[] = [
      "from_address",
      "reply_to",
      "daily_limit",
      "marketing_requires_opt_in",
      "auto_thank_you",
      "thank_you_delay_minutes",
      "thank_you_subject",
      "thank_you_body",
      "auto_unfinished",
      "unfinished_delay_hours",
      "unfinished_subject",
      "unfinished_body",
      "auto_winback",
      "winback_days",
      "winback_subject",
      "winback_body",
    ];
    const next = Object.fromEntries(keys.map((k) => [k, merged[k]]));
    setSaving(true);
    const { error } = await db.from("marketing_settings").update(next).eq("id", 1);
    setSaving(false);
    if (error) {
      toast.error("Could not save. Please try again.");
      return;
    }
    toast.success("Saved.");
    await load();
  };

  const toggle = (key: "auto_thank_you" | "auto_unfinished" | "auto_winback") => {
    if (!settings) return;
    void save({ [key]: !settings[key] });
  };

  const sendTest = async (subject: string, body: string) => {
    const { error } = await db.rpc("send_test_email", {
      _to: testTo,
      _subject: subject,
      _body: body,
    });
    if (error) {
      toast.error(error.message || "Could not send the test.");
      return;
    }
    toast.success(
      status?.has_key
        ? `Test sent to ${testTo}. It should arrive within a minute.`
        : "Test queued. It will send once the Resend key is added.",
    );
    setTimeout(() => void load(), 4000);
  };

  const cancelQueued = async () => {
    const { data, error } = await db.rpc("cancel_queued_emails");
    if (error) {
      toast.error("Could not cancel.");
      return;
    }
    toast.success(`Cancelled ${data ?? 0} waiting emails.`);
    await load();
  };

  if (missing) {
    return (
      <div className="rounded-2xl border-2 border-coral/50 bg-white p-6">
        <h1 className="text-display text-3xl text-leaf-deep">Email automations</h1>
        <p className="mt-3 text-brown">
          Email isn't set up in the database yet. Run <b>email-marketing-setup.sql</b> in the
          Supabase SQL Editor, then refresh this page.
        </p>
        <Button className="mt-4" variant="outline" onClick={() => void load()}>
          <RefreshCw /> Check again
        </Button>
      </div>
    );
  }
  if (!settings)
    return (
      <p role="status" className="py-10 text-center text-lg text-brown">
        Loading email settings…
      </p>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-display text-3xl text-leaf-deep">Email automations</h1>
        <Button variant="outline" onClick={() => void load()}>
          <RefreshCw /> Refresh
        </Button>
      </div>

      {status && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Health
            ok={status.has_key}
            label={status.has_key ? "Resend key added" : "Resend key missing"}
            help={
              status.has_key
                ? "Emails can go out."
                : "Add it with STEP 2 in the setup SQL. Nothing sends until then."
            }
          />
          <Health
            ok={status.scheduler_on}
            label={status.scheduler_on ? "Scheduler running" : "Scheduler off"}
            help="Checks every minute for emails to send."
          />
          <Stat
            label="Sent in last 24 hours"
            value={`${status.sent_24h} / ${settings.daily_limit}`}
          />
          <Stat
            label="Waiting to send"
            value={String(status.queued)}
            sub={
              status.failed_7d
                ? `${status.failed_7d} failed this week`
                : `${status.unsubscribed} unsubscribed`
            }
            warn={status.failed_7d > 0}
          />
        </div>
      )}

      <Automation
        title="Thank you after an order"
        help="Goes to customers who gave an email, a little while after they order. Only orders placed after you switch this on."
        on={settings.auto_thank_you}
        onToggle={() => toggle("auto_thank_you")}
        subject={settings.thank_you_subject}
        body={settings.thank_you_body}
        onSubject={(v) => patch({ thank_you_subject: v })}
        onBody={(v) => patch({ thank_you_body: v })}
        placeholders="{first_name} and {order_ref} are filled in for you."
        onTest={() => void sendTest(settings.thank_you_subject, settings.thank_you_body)}
      >
        <NumberField
          label="Send after (minutes)"
          value={settings.thank_you_delay_minutes}
          min={0}
          max={10080}
          onChange={(v) => patch({ thank_you_delay_minutes: v })}
        />
      </Automation>

      <Automation
        title="Unfinished checkout nudge"
        help="Goes to people who entered an email at checkout but didn't finish, unless they ordered anyway. At most one a week per person."
        on={settings.auto_unfinished}
        onToggle={() => toggle("auto_unfinished")}
        subject={settings.unfinished_subject}
        body={settings.unfinished_body}
        onSubject={(v) => patch({ unfinished_subject: v })}
        onBody={(v) => patch({ unfinished_body: v })}
        placeholders="{first_name} is filled in for you."
        onTest={() => void sendTest(settings.unfinished_subject, settings.unfinished_body)}
      >
        <NumberField
          label="Send after (hours)"
          value={settings.unfinished_delay_hours}
          min={1}
          max={72}
          onChange={(v) => patch({ unfinished_delay_hours: v })}
        />
      </Automation>

      <Automation
        title="We miss you (win-back)"
        help={`Goes to past customers who haven't ordered in a while (up to a year back). At most one every 60 days per person.${settings.marketing_requires_opt_in ? " Only people who agreed to news and offers." : ""}`}
        on={settings.auto_winback}
        onToggle={() => toggle("auto_winback")}
        subject={settings.winback_subject}
        body={settings.winback_body}
        onSubject={(v) => patch({ winback_subject: v })}
        onBody={(v) => patch({ winback_body: v })}
        placeholders="{first_name} is filled in for you."
        onTest={() => void sendTest(settings.winback_subject, settings.winback_body)}
      >
        <NumberField
          label="After this many days without an order"
          value={settings.winback_days}
          min={7}
          max={365}
          onChange={(v) => patch({ winback_days: v })}
        />
      </Automation>

      <section className="rounded-2xl border-2 border-border bg-white p-5">
        <h2 className="text-xl font-bold text-leaf-deep">Sending settings</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <TextField
            label="From"
            value={settings.from_address}
            onChange={(v) => patch({ from_address: v })}
            help="Must use the domain you verified in Resend."
          />
          <TextField
            label="Replies go to"
            value={settings.reply_to}
            onChange={(v) => patch({ reply_to: v })}
          />
          <NumberField
            label="Most emails per day"
            value={settings.daily_limit}
            min={0}
            max={50000}
            onChange={(v) => patch({ daily_limit: v })}
            help="Resend's free plan allows 100 a day."
          />
          <TextField label="Send test emails to" value={testTo} onChange={setTestTo} />
        </div>
        <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm text-brown">
          <input
            type="checkbox"
            checked={settings.marketing_requires_opt_in}
            onChange={(e) => patch({ marketing_requires_opt_in: e.target.checked })}
            className="mt-0.5 h-4 w-4 accent-[var(--leaf-deep)]"
          />
          <span>
            <b className="text-leaf-deep">News and offers only to people who agreed</b> (ticked the
            box at checkout or sign-up). Your privacy policy promises this, so keep it on unless the
            policy changes. Thank-you and unfinished-checkout emails are about their own order, so
            they still go out.
          </span>
        </label>
      </section>

      {dirty && (
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-leaf-deep bg-white p-4 shadow-lg">
          <span className="font-semibold text-leaf-deep">You have unsaved changes.</span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setSettings(saved)}>
              Undo
            </Button>
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      )}

      <section className="rounded-2xl border-2 border-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-leaf-deep">Recent emails</h2>
          {status && status.queued > 0 && (
            <Button variant="outline" size="sm" onClick={() => void cancelQueued()}>
              <XCircle /> Cancel {status.queued} waiting
            </Button>
          )}
        </div>
        {outbox.length === 0 ? (
          <p className="mt-3 text-brown">No emails yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-brown">
                <tr>
                  <th className="py-2 pr-3">When</th>
                  <th className="pr-3">Type</th>
                  <th className="pr-3">To</th>
                  <th className="pr-3">Subject</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {outbox.map((r) => (
                  <tr key={r.id} className="border-t border-border/60 align-top">
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {new Date(r.sent_at ?? r.created_at).toLocaleString("en-TT", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="pr-3 whitespace-nowrap">{KIND_LABEL[r.kind] ?? r.kind}</td>
                    <td className="pr-3">{r.to_email}</td>
                    <td className="pr-3">{r.subject}</td>
                    <td
                      className={
                        r.status === "failed"
                          ? "text-coral"
                          : r.status === "sent"
                            ? "text-leaf-deep"
                            : "text-brown"
                      }
                      title={r.error ?? undefined}
                    >
                      {r.status === "sending" ? "sending" : r.status}
                      {r.error && r.status !== "sent" ? `: ${r.error.slice(0, 60)}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Automation(props: {
  title: string;
  help: string;
  on: boolean;
  onToggle: () => void;
  subject: string;
  body: string;
  onSubject: (v: string) => void;
  onBody: (v: string) => void;
  placeholders: string;
  onTest: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-2xl border-2 bg-white p-5 ${props.on ? "border-leaf-deep" : "border-border"}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold text-leaf-deep">{props.title}</h2>
          <p className="text-sm text-brown">{props.help}</p>
        </div>
        <button
          role="switch"
          aria-checked={props.on}
          aria-label={`${props.title}: ${props.on ? "on" : "off"}`}
          onClick={props.onToggle}
          className={`relative h-8 w-14 shrink-0 rounded-full transition ${props.on ? "bg-leaf-deep" : "bg-border"}`}
        >
          <span
            className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${props.on ? "left-7" : "left-1"}`}
          />
        </button>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_240px]">
        <TextField label="Subject" value={props.subject} onChange={props.onSubject} />
        {props.children}
      </div>
      <label className="mt-3 block text-sm font-semibold text-brown">
        Message <span className="font-normal">({props.placeholders})</span>
        <textarea
          value={props.body}
          onChange={(e) => props.onBody(e.target.value)}
          rows={6}
          className="mt-1 w-full rounded-lg border-2 border-border px-3 py-2 text-base text-leaf-deep"
        />
      </label>
      <Button className="mt-2" variant="outline" size="sm" onClick={props.onTest}>
        <Send /> Send me a test
      </Button>
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  help?: string;
}) {
  return (
    <label className="block text-sm font-semibold text-brown">
      {label}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-lg border-2 border-border px-3 py-2 text-base text-leaf-deep"
      />
      {help && <span className="mt-1 block text-xs font-normal">{help}</span>}
    </label>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
  help,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  help?: string;
}) {
  return (
    <label className="block text-sm font-semibold text-brown">
      {label}
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || 0)))}
        className="mt-1 w-full rounded-lg border-2 border-border px-3 py-2 text-base text-leaf-deep"
      />
      {help && <span className="mt-1 block text-xs font-normal">{help}</span>}
    </label>
  );
}

function Health({ ok, label, help }: { ok: boolean; label: string; help: string }) {
  return (
    <div
      className={`rounded-2xl border-2 bg-white p-4 ${ok ? "border-leaf-soft/60" : "border-coral/60"}`}
    >
      <div className={`flex items-center gap-2 font-bold ${ok ? "text-leaf-deep" : "text-coral"}`}>
        {ok ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
        {label}
      </div>
      <div className="mt-1 text-sm text-brown">{help}</div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  warn,
}: {
  label: string;
  value: string;
  sub?: string;
  warn?: boolean;
}) {
  return (
    <div className="rounded-2xl border-2 border-border bg-white p-4">
      <div className="text-sm font-semibold text-brown">{label}</div>
      <div className="text-2xl font-bold text-leaf-deep">{value}</div>
      {sub && <div className={`text-sm ${warn ? "text-coral" : "text-brown"}`}>{sub}</div>}
    </div>
  );
}
