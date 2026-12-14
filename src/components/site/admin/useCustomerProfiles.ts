import { useCallback, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useVisibleRefresh } from "@/hooks/use-visible-refresh";

export type CustomerProfileRow = {
  customer_key: string;
  name: string | null;
  dietary: string | null;
  preferences: string | null;
  notes: string | null;
  hidden: boolean;
  updated_at: string;
};

// customer_profiles comes from customer-profiles-setup.sql and is not in the generated types yet.
const table = () => (supabase as unknown as { from: (t: string) => any }).from("customer_profiles"); // eslint-disable-line @typescript-eslint/no-explicit-any

const SETUP_HINT = "Run customer-profiles-setup.sql in Supabase first.";
const missingTable = (msg: string) => /relation|schema cache|does not exist|not find/i.test(msg);

/** Notes, dietary needs and the "removed from list" flag the admin keeps per customer. */
export function useCustomerProfiles() {
  const [profiles, setProfiles] = useState<Record<string, CustomerProfileRow>>({});
  const [ready, setReady] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await table().select("*").limit(10000);
    if (error) {
      setReady(false);
      return;
    }
    setReady(true);
    const map: Record<string, CustomerProfileRow> = {};
    ((data ?? []) as CustomerProfileRow[]).forEach((r) => (map[r.customer_key] = r));
    setProfiles(map);
  }, []);
  useVisibleRefresh(load);

  const save = async (
    key: string,
    patch: Partial<Omit<CustomerProfileRow, "customer_key" | "updated_at">>,
  ) => {
    const { error } = await table().upsert(
      { customer_key: key, ...patch },
      { onConflict: "customer_key" },
    );
    if (error) {
      toast.error(missingTable(error.message) ? SETUP_HINT : "Could not save. Please try again.");
      return false;
    }
    await load();
    return true;
  };

  /** Hide or restore several customers at once. Their orders are never touched. */
  const setHidden = async (people: { key: string; name: string }[], hidden: boolean) => {
    const { error } = await table().upsert(
      people.map((p) => ({ customer_key: p.key, name: p.name, hidden })),
      { onConflict: "customer_key" },
    );
    if (error) {
      toast.error(missingTable(error.message) ? SETUP_HINT : "Could not update. Please try again.");
      return false;
    }
    await load();
    return true;
  };

  return { profiles, profilesReady: ready, saveProfile: save, setHidden, reloadProfiles: load };
}
