-- ════════════════════════════════════════════════════════════════════════
-- CCGC Green Points: missing order requests + top 3 leaderboard
-- Run ONCE in Supabase > SQL Editor (project ohlzdaayhrkihjwvwqgs). Safe to run again.
--
-- 1. A signed-in customer can send the date and items of an order that is
--    not on their account. You answer it in Admin > More > Points requests.
-- 2. The Green Points page can show the top 3 customers by points, as a
--    first name and last initial only.
-- ════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.loyalty_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_date date NOT NULL,
  items text NOT NULL CHECK (char_length(items) BETWEEN 2 AND 600),
  contact text CHECK (char_length(contact) <= 120),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','check_again')),
  reply text CHECK (char_length(reply) <= 600),
  -- Points added by hand. Stays 0 when the order itself was linked, since the order carries its own points.
  points_awarded numeric(8,1) NOT NULL DEFAULT 0 CHECK (points_awarded BETWEEN 0 AND 1000),
  linked_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_loyalty_claims_user ON public.loyalty_claims(user_id);
ALTER TABLE public.loyalty_claims ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.loyalty_claims FROM anon, authenticated;
GRANT SELECT ON public.loyalty_claims TO authenticated;
DROP POLICY IF EXISTS "Customers see own claims" ON public.loyalty_claims;
CREATE POLICY "Customers see own claims" ON public.loyalty_claims FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Customers send a request here; they cannot write to the table directly.
CREATE OR REPLACE FUNCTION public.submit_loyalty_claim(_order_date date, _items text, _contact text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'America/Port_of_Spain')::date;
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  IF _order_date IS NULL OR _order_date > v_today OR _order_date < DATE '2020-01-01' THEN
    RAISE EXCEPTION 'Please choose the date you ordered.';
  END IF;
  IF char_length(btrim(coalesce(_items, ''))) NOT BETWEEN 2 AND 600 THEN
    RAISE EXCEPTION 'Please tell us what you ordered.';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('loyalty_claim' || v_user::text));
  IF (SELECT count(*) FROM loyalty_claims WHERE user_id = v_user AND status = 'pending') >= 10 THEN
    RAISE EXCEPTION 'We are still checking your last few orders. We will reply to those first.';
  END IF;
  INSERT INTO loyalty_claims (user_id, order_date, items, contact)
  VALUES (v_user, _order_date, btrim(_items), nullif(left(btrim(coalesce(_contact, '')), 120), ''))
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;

-- Everything the admin page needs to answer a request.
CREATE OR REPLACE FUNCTION public.admin_loyalty_claims()
RETURNS TABLE (id uuid, order_date date, items text, contact text, status text, reply text, points_awarded numeric,
  linked_order_id uuid, created_at timestamptz, answered_at timestamptz, customer_name text, email text, phone text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT coalesce(has_role(auth.uid(), 'admin'), false) THEN RAISE EXCEPTION 'Admins only'; END IF;
  RETURN QUERY
  SELECT c.id, c.order_date, c.items, c.contact, c.status, c.reply, c.points_awarded, c.linked_order_id, c.created_at,
    c.answered_at, nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''), u.email::text, p.phone
  FROM loyalty_claims c JOIN auth.users u ON u.id = c.user_id LEFT JOIN profiles p ON p.id = c.user_id
  ORDER BY c.created_at DESC LIMIT 500;
END $$;

-- Approve (by linking the order, or by adding points by hand) or ask the customer to check again.
CREATE OR REPLACE FUNCTION public.admin_answer_loyalty_claim(
  _claim_id uuid, _status text, _reply text DEFAULT NULL, _order_id uuid DEFAULT NULL, _points numeric DEFAULT 0)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_claim loyalty_claims;
BEGIN
  IF NOT coalesce(has_role(auth.uid(), 'admin'), false) THEN RAISE EXCEPTION 'Admins only'; END IF;
  SELECT * INTO v_claim FROM loyalty_claims WHERE id = _claim_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'That request no longer exists.'; END IF;
  IF v_claim.status = 'approved' THEN RAISE EXCEPTION 'That request was already approved.'; END IF;
  IF _status NOT IN ('approved', 'check_again') THEN RAISE EXCEPTION 'Unknown answer.'; END IF;
  IF _status = 'approved' AND _order_id IS NOT NULL THEN
    -- Only orders nobody owns yet, so an order can never be moved away from another customer.
    UPDATE orders SET user_id = v_claim.user_id WHERE id = _order_id AND user_id IS NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'That order is already on an account.'; END IF;
  ELSIF _status = 'approved' AND coalesce(_points, 0) <= 0 THEN
    RAISE EXCEPTION 'Link an order or enter the points to add.';
  END IF;
  UPDATE loyalty_claims SET status = _status, reply = nullif(left(btrim(coalesce(_reply, '')), 600), ''),
    linked_order_id = CASE WHEN _status = 'approved' THEN _order_id END,
    points_awarded = CASE WHEN _status = 'approved' AND _order_id IS NULL THEN _points ELSE 0 END,
    answered_at = now()
  WHERE id = _claim_id;
END $$;

-- Top 3 for the public page. Counts orders you marked done or paid, so a made-up order cannot reach the board.
-- Orders are added up by phone number, so orders placed without signing in count too.
-- Leaves out admins and customers removed from the Customers list.
CREATE OR REPLACE FUNCTION public.loyalty_leaderboard()
RETURNS TABLE (place int, name text, points numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_hidden text[] := '{}';
BEGIN
  IF to_regclass('public.customer_profiles') IS NOT NULL THEN
    EXECUTE $q$SELECT coalesce(array_agg(right(regexp_replace(customer_key, '\D', '', 'g'), 7)), '{}')
      FROM public.customer_profiles WHERE hidden AND customer_key LIKE 'p:%'$q$ INTO v_hidden;
  END IF;
  RETURN QUERY
  WITH counted AS (
    SELECT o.user_id, o.customer_name, o.created_at, o.loyalty_points,
      CASE WHEN length(regexp_replace(coalesce(o.phone, ''), '\D', '', 'g')) >= 7
        THEN right(regexp_replace(o.phone, '\D', '', 'g'), 7) ELSE coalesce(o.user_id::text, 'o' || o.id::text) END AS who
    FROM orders o
    WHERE o.status <> 'cancelled' AND o.simple_status <> 'cancelled'
      AND (o.simple_status = 'done' OR o.payment_received)
      AND NOT EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = o.user_id AND r.role = 'admin')
  ), names AS (
    SELECT DISTINCT ON (who) who,
      regexp_split_to_array(btrim(regexp_replace(customer_name, '[^[:alpha:]'' -]', '', 'g')), '\s+') AS parts
    FROM counted WHERE btrim(regexp_replace(coalesce(customer_name, ''), '[^[:alpha:]'' -]', '', 'g')) <> ''
    ORDER BY who, created_at DESC
  ), added AS (
    SELECT coalesce((SELECT x.who FROM counted x WHERE x.user_id = c.user_id ORDER BY x.created_at DESC LIMIT 1), c.user_id::text) AS who,
      c.points_awarded AS pts
    FROM loyalty_claims c WHERE c.status = 'approved' AND c.points_awarded > 0
  ), totals AS (
    SELECT t.who, sum(t.pts) AS pts FROM (
      SELECT counted.who, counted.loyalty_points::numeric AS pts FROM counted UNION ALL SELECT added.who, added.pts FROM added
    ) t GROUP BY t.who
  )
  SELECT (row_number() OVER (ORDER BY totals.pts DESC, totals.who))::int,
    left(initcap(names.parts[1]), 20) ||
      CASE WHEN array_length(names.parts, 1) > 1 THEN ' ' || upper(left(names.parts[array_length(names.parts, 1)], 1)) || '.' ELSE '' END,
    totals.pts
  FROM totals JOIN names ON names.who = totals.who
  WHERE totals.pts > 0 AND NOT (totals.who = ANY (v_hidden))
  ORDER BY totals.pts DESC, totals.who LIMIT 3;
END $$;

REVOKE EXECUTE ON FUNCTION public.submit_loyalty_claim(date, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_loyalty_claims() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_answer_loyalty_claim(uuid, text, text, uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_loyalty_claim(date, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_loyalty_claims() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_answer_loyalty_claim(uuid, text, text, uuid, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.loyalty_leaderboard() TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
SELECT 'Green Points requests and leaderboard are ready' AS status;
