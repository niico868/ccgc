import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { pointsBalance } from "@/lib/loyalty";
import { rememberReturnTo } from "@/lib/return-to";

export type Claim = {
  id: string;
  order_date: string;
  items: string;
  status: string;
  reply: string | null;
  points_awarded: number;
};
export type GreenPoints = {
  name: string;
  points: number;
  orders: number;
  claims: Claim[];
};

/** The signed-in customer's points, orders and requests. `me` is null when signed out. */
export function useGreenPoints() {
  const [userId, setUserId] = useState<string | null>(null);
  const [me, setMe] = useState<GreenPoints | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUserId(s?.user.id ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    if (!userId) {
      setMe(null);
      return;
    }
    const [profile, orders, claims] = await Promise.all([
      supabase.from("profiles").select("first_name,last_name").eq("id", userId).maybeSingle(),
      supabase.from("orders").select("status,loyalty_points").eq("user_id", userId),
      supabase
        .from("loyalty_claims")
        .select("id,order_date,items,status,reply,points_awarded")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    ]);
    if (orders.error) return;
    const mine = orders.data.filter((o) => o.status !== "cancelled");
    const requests = (claims.data ?? []) as Claim[];
    const added = requests
      .filter((c) => c.status === "approved")
      .reduce((n, c) => n + Number(c.points_awarded), 0);
    setMe({
      name: [profile.data?.first_name, profile.data?.last_name].filter(Boolean).join(" "),
      points: pointsBalance(mine, added),
      orders: mine.length,
      claims: requests,
    });
  }, [userId]);
  useEffect(() => void load(), [load]);

  return { signedIn: !!userId, me, reload: load };
}

/** Google sign-in that brings the customer back to the Green Points page. */
export async function signInWithGoogle(): Promise<string | null> {
  rememberReturnTo("/loyalty");
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/loyalty` },
  });
  return error?.message ?? null;
}
