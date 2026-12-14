import { useCallback, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useVisibleRefresh } from "@/hooks/use-visible-refresh";

/** One order as the admin pages read it (all columns). */
export type AdminOrder = {
  id: string;
  order_ref: string;
  customer_name: string | null;
  phone: string | null;
  email: string | null;
  fulfillment: string | null;
  pickup_location: string | null;
  delivery_address: string | null;
  delivery_zone: string | null;
  fulfillment_window: string | null;
  required_fulfillment_date: string | null;
  payment_method: string | null;
  payment_received: boolean;
  amount_received: number;
  notes: string | null;
  allergy_info: string | null;
  drop_off_instructions: string | null;
  admin_note: string | null;
  subtotal: number;
  delivery_fee: number;
  discount_code: string | null;
  discount_amount: number;
  total: number;
  simple_status: "pending" | "done" | "cancelled";
  recurring_frequency: string | null;
  completed_at: string | null;
  created_at: string;
};

export type AdminOrderItem = {
  id: string;
  order_id: string;
  product_name: string;
  category: string;
  quantity: number;
  protein: string | null;
  size: string | null;
  unit_price: number;
  line_total: number;
  excluded_ingredients: string | null;
  item_instructions: string | null;
};

/** Which Christmas labels an order carries, from its items. */
export function christmasLabels(items: Pick<AdminOrderItem, "category">[]): ("lunch" | "treats")[] {
  const out: ("lunch" | "treats")[] = [];
  if (items.some((i) => i.category === "christmas")) out.push("lunch");
  if (items.some((i) => i.category === "treat")) out.push("treats");
  return out;
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  done: "Done",
  cancelled: "Cancelled",
};

/** Loads every order and its items, page by page. */
export function useAllOrders() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [itemsByOrder, setItemsByOrder] = useState<Record<string, AdminOrderItem[]>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const list: AdminOrder[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id")
          .range(offset, offset + 999);
        if (error) throw error;
        list.push(...((data ?? []) as unknown as AdminOrder[]));
        if (!data || data.length < 1000) break;
      }
      setOrders(list);
      setItemsByOrder(await loadItems(list.map((o) => o.id)));
    } catch {
      toast.error("Could not load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useVisibleRefresh(load);
  return { orders, itemsByOrder, loading, reload: load };
}

export async function loadItems(ids: string[]): Promise<Record<string, AdminOrderItem[]>> {
  const grouped: Record<string, AdminOrderItem[]> = {};
  for (let start = 0; start < ids.length; start += 100) {
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await supabase
        .from("order_items")
        .select("*")
        .in("order_id", ids.slice(start, start + 100))
        .order("id")
        .range(offset, offset + 999);
      if (error) throw error;
      ((data ?? []) as unknown as AdminOrderItem[]).forEach((r) =>
        (grouped[r.order_id] ||= []).push(r),
      );
      if (!data || data.length < 1000) break;
    }
  }
  return grouped;
}

/* ───────────────────────── Bulk actions ───────────────────────── */

type Outcome = { changed: number; error: string | null };

const plural = (n: number) => `${n} order${n === 1 ? "" : "s"}`;

/** Shows the right message for a bulk change and says whether everything changed. */
export function reportOutcome(r: Outcome, asked: number, done: string): boolean {
  if (r.error) toast.error(r.error);
  else if (r.changed < asked)
    toast.error(
      `Only ${r.changed} of ${asked} orders changed. You may not have permission for this.`,
    );
  else toast.success(`${plural(r.changed)} ${done}`);
  return !r.error && r.changed === asked;
}

async function update(ids: string[], patch: Record<string, unknown>): Promise<Outcome> {
  const { data, error } = await supabase
    .from("orders")
    .update(patch as never)
    .in("id", ids)
    .select("id");
  return { changed: data?.length ?? 0, error: error?.message ?? null };
}

export const orderActions = {
  markDone: (ids: string[]) =>
    update(ids, {
      simple_status: "done",
      status: "completed",
      completed_at: new Date().toISOString(),
    }),
  markPending: (ids: string[]) =>
    update(ids, { simple_status: "pending", status: "received", completed_at: null }),
  cancel: (ids: string[]) =>
    update(ids, {
      simple_status: "cancelled",
      status: "cancelled",
      completed_at: new Date().toISOString(),
    }),
  /** Each order records its own total as the amount received. */
  markPaid: async (orders: Pick<AdminOrder, "id" | "total">[]): Promise<Outcome> => {
    const now = new Date().toISOString();
    const results = await Promise.all(
      orders.map((o) =>
        supabase
          .from("orders")
          .update({
            payment_received: true,
            payment_received_at: now,
            amount_received: Number(o.total),
          } as never)
          .eq("id", o.id)
          .select("id"),
      ),
    );
    return {
      changed: results.reduce((n, r) => n + (r.data?.length ?? 0), 0),
      error: results.find((r) => r.error)?.error?.message ?? null,
    };
  },
  markUnpaid: (ids: string[]) =>
    update(ids, { payment_received: false, payment_received_at: null, amount_received: 0 }),
  remove: async (ids: string[]): Promise<Outcome> => {
    const { data, error } = await supabase.from("orders").delete().in("id", ids).select("id");
    return { changed: data?.length ?? 0, error: error?.message ?? null };
  },
};
