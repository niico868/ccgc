import { useCallback, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useVisibleRefresh } from "@/hooks/use-visible-refresh";
import type { Consent, ExtraContact, StatsItem, StatsOrder } from "@/lib/business-stats";

const ORDER_COLUMNS =
  "id,order_ref,customer_name,phone,email,total,simple_status,payment_received,required_fulfillment_date,created_at";
const ITEM_COLUMNS = "order_id,product_name,quantity,line_total";

/** Every order (all statuses) plus the last 30 days of order items, for the Dashboard and Customers tabs. */
export function useBusinessData() {
  const [orders, setOrders] = useState<StatsOrder[]>([]);
  const [items, setItems] = useState<StatsItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const list: StatsOrder[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase
          .from("orders")
          .select(ORDER_COLUMNS)
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + 999);
        if (error) throw error;
        list.push(...((data ?? []) as unknown as StatsOrder[]));
        if (!data || data.length < 1000) break;
      }
      const cutoff = Date.now() - 31 * 24 * 60 * 60 * 1000;
      const recentIds = list
        .filter((o) => new Date(o.created_at).getTime() >= cutoff)
        .map((o) => o.id);
      const rows: StatsItem[] = [];
      for (let start = 0; start < recentIds.length; start += 100) {
        const ids = recentIds.slice(start, start + 100);
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await supabase
            .from("order_items")
            .select(ITEM_COLUMNS)
            .in("order_id", ids)
            .order("id")
            .range(offset, offset + 999);
          if (error) throw error;
          rows.push(...((data ?? []) as unknown as StatsItem[]));
          if (!data || data.length < 1000) break;
        }
      }
      setOrders(list);
      setItems(rows);
    } catch {
      toast.error("Could not load business numbers. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useVisibleRefresh(load);
  return { orders, items, loading, reload: load };
}

type ContactRow = {
  id: string;
  import_key: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  source: "manual" | "old_site";
  past_orders: number;
  past_spent: number | string;
  first_order_at: string | null;
  last_order_at: string | null;
  note: string | null;
  created_at: string;
};
type AccountRow = {
  name: string | null;
  email: string | null;
  phone: string | null;
  marketing_opt_in: boolean;
  created_at: string;
};

// These come from customer-management-setup.sql / email-marketing-setup.sql and are not in the generated types yet.
const db = supabase as unknown as {
  from: (t: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
  rpc: (f: string) => Promise<{ data: any; error: { message: string } | null }>; // eslint-disable-line @typescript-eslint/no-explicit-any
};

/** Accounts, old-site customers, people added by hand, and offer consent. Each part is optional until its SQL is run. */
export function useCustomerContacts() {
  const [extras, setExtras] = useState<ExtraContact[]>([]);
  const [consent, setConsent] = useState<Consent[]>([]);
  const [contactsReady, setContactsReady] = useState(true);

  const load = useCallback(async () => {
    const [contacts, accounts, consentRows] = await Promise.all([
      db
        .from("customer_contacts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5000),
      db.rpc("admin_customer_accounts"),
      db.from("marketing_consent").select("email,opted_in").limit(10000),
    ]);
    const list: ExtraContact[] = [];
    if (!contacts.error) {
      for (const r of (contacts.data ?? []) as ContactRow[]) {
        list.push({
          source: r.source,
          id: r.id,
          importKey: r.import_key,
          name: r.name,
          phone: r.phone,
          email: r.email,
          at: r.created_at,
          pastOrders: r.past_orders,
          pastSpent: Number(r.past_spent),
          firstOrderAt: r.first_order_at,
          lastOrderAt: r.last_order_at,
          note: r.note,
        });
      }
    }
    if (!accounts.error) {
      for (const r of (accounts.data ?? []) as AccountRow[]) {
        list.push({
          source: "account",
          name: r.name,
          phone: r.phone,
          email: r.email,
          at: r.created_at,
          optIn: r.marketing_opt_in,
        });
      }
    }
    setContactsReady(!contacts.error && !accounts.error);
    setExtras(list);
    setConsent(consentRows.error ? [] : ((consentRows.data ?? []) as Consent[]));
  }, []);

  useVisibleRefresh(load);
  return { extras, consent, contactsReady, reloadContacts: load };
}
