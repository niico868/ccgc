import { useCallback, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useVisibleRefresh } from "@/hooks/use-visible-refresh";
import type { StatsItem, StatsOrder } from "@/lib/business-stats";

const ORDER_COLUMNS =
  "id,customer_name,phone,email,total,simple_status,payment_received,required_fulfillment_date,created_at";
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
