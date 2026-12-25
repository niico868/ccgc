import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useVisibleRefresh } from "@/hooks/use-visible-refresh";
import { countItems, pointsBalance } from "@/lib/loyalty";
import { rememberReturnTo } from "@/lib/return-to";

export type Claim = {
  id: string;
  order_date: string;
  items: string;
  status: string;
  reply: string | null;
  points_awarded: number;
};
export type PointsOrder = {
  id: string;
  order_ref: string;
  created_at: string;
  food: number;
  drink: number;
  points: number;
};
export type GreenPoints = {
  userId: string;
  name: string;
  points: number;
  /** Points our team added by hand, already part of `points`. */
  added: number;
  food: number;
  drink: number;
  orders: PointsOrder[];
  claims: Claim[];
};

const REFRESH_MS = 20_000;

/**
 * The signed-in customer's own points, orders and requests, kept up to date while the page is open.
 * `me` is null when signed out.
 */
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
      supabase
        .from("orders")
        .select("id,order_ref,created_at,items,status,loyalty_points")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("loyalty_claims")
        .select("id,order_date,items,status,reply,points_awarded")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    ]);
    if (orders.error) return;
    const mine = orders.data
      .filter((o) => o.status !== "cancelled")
      .map((o) => ({
        id: o.id,
        order_ref: o.order_ref,
        created_at: o.created_at,
        points: Number(o.loyalty_points ?? 0),
        ...countItems(o.items),
      }));
    const requests = (claims.data ?? []) as Claim[];
    const added = requests
      .filter((c) => c.status === "approved")
      .reduce((n, c) => n + Number(c.points_awarded), 0);
    setMe({
      userId,
      name: [profile.data?.first_name, profile.data?.last_name].filter(Boolean).join(" "),
      points: pointsBalance(orders.data, added),
      added,
      food: mine.reduce((n, o) => n + o.food, 0),
      drink: mine.reduce((n, o) => n + o.drink, 0),
      orders: mine,
      claims: requests,
    });
  }, [userId]);
  useVisibleRefresh(load, true, REFRESH_MS);

  // Never show one account's numbers to another while the new ones load.
  return { signedIn: !!userId, me: me?.userId === userId ? me : null, reload: load };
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
