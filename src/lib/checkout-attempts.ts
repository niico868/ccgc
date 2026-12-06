import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export type AttemptStage = "basket" | "checkout_started" | "details_entered" | "submit_clicked" | "failed" | "submitted";

/** Recovery telemetry must never affect the ordering path, including rejected promises. */
export function saveCheckoutAttempt(key: string, payload: Record<string, unknown>): void {
  if (!key || typeof window === "undefined") return;
  try {
    void Promise.resolve(supabase.rpc("upsert_checkout_attempt", {
      _key: key,
      _payload: { ...payload, page_host: window.location.host, user_agent: navigator.userAgent } as Json,
    })).catch(() => {});
  } catch { /* Ordering takes priority over recovery telemetry. */ }
}