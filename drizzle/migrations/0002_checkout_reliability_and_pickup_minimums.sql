CREATE TABLE public.checkout_attempts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), attempt_key uuid UNIQUE NOT NULL,
 stage text NOT NULL CHECK (stage IN ('basket','checkout_started','details_entered','submit_clicked','failed','submitted')),
 customer_name text, phone text, email text, fulfillment text, pickup_location text, delivery_address text, required_fulfillment_date text,
 items jsonb NOT NULL DEFAULT '[]', item_count int DEFAULT 0, subtotal numeric DEFAULT 0, total numeric DEFAULT 0,
 last_error text, error_count int DEFAULT 0, order_ref text, user_id uuid NULL, page_host text, user_agent text,
 created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now(), contacted_at timestamptz NULL
);
GRANT SELECT ON public.checkout_attempts TO authenticated;
GRANT UPDATE (contacted_at) ON public.checkout_attempts TO authenticated;
GRANT ALL ON public.checkout_attempts TO service_role;
ALTER TABLE public.checkout_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read checkout attempts" ON public.checkout_attempts FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins mark attempts contacted" ON public.checkout_attempts FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE INDEX checkout_attempts_recent ON public.checkout_attempts (updated_at DESC) WHERE stage <> 'submitted';
CREATE OR REPLACE FUNCTION public.upsert_checkout_attempt(_key uuid, _payload jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _stage text := _payload->>'stage'; _items jsonb;
BEGIN
 IF _key IS NULL OR _stage NOT IN ('basket','checkout_started','details_entered','submit_clicked','failed','submitted') THEN RETURN; END IF;
 SELECT COALESCE(jsonb_agg(value), '[]'::jsonb) INTO _items FROM (SELECT value FROM jsonb_array_elements(CASE WHEN jsonb_typeof(_payload->'items') = 'array' THEN _payload->'items' ELSE '[]'::jsonb END) LIMIT 50) capped;
 INSERT INTO public.checkout_attempts AS a (attempt_key,stage,customer_name,phone,email,fulfillment,pickup_location,delivery_address,required_fulfillment_date,items,item_count,subtotal,total,last_error,error_count,user_id,page_host,user_agent)
 VALUES (_key,_stage,left(_payload->>'customer_name',500),left(_payload->>'phone',500),left(_payload->>'email',500),left(_payload->>'fulfillment',500),left(_payload->>'pickup_location',500),left(_payload->>'delivery_address',500),left(_payload->>'required_fulfillment_date',500),_items,COALESCE((_payload->>'item_count')::int,0),COALESCE((_payload->>'subtotal')::numeric,0),COALESCE((_payload->>'total')::numeric,0),left(_payload->>'last_error',500),CASE WHEN _stage='failed' THEN 1 ELSE 0 END,auth.uid(),left(_payload->>'page_host',500),left(_payload->>'user_agent',500))
 ON CONFLICT (attempt_key) DO UPDATE SET
 stage = CASE WHEN a.stage='submitted' THEN 'submitted' WHEN array_position(ARRAY['basket','checkout_started','details_entered','submit_clicked','failed','submitted'],EXCLUDED.stage) >= array_position(ARRAY['basket','checkout_started','details_entered','submit_clicked','failed','submitted'],a.stage) THEN EXCLUDED.stage ELSE a.stage END,
 customer_name=COALESCE(EXCLUDED.customer_name,a.customer_name),phone=COALESCE(EXCLUDED.phone,a.phone),email=COALESCE(EXCLUDED.email,a.email),fulfillment=EXCLUDED.fulfillment,pickup_location=COALESCE(EXCLUDED.pickup_location,a.pickup_location),delivery_address=COALESCE(EXCLUDED.delivery_address,a.delivery_address),required_fulfillment_date=EXCLUDED.required_fulfillment_date,items=EXCLUDED.items,item_count=EXCLUDED.item_count,subtotal=EXCLUDED.subtotal,total=EXCLUDED.total,last_error=COALESCE(EXCLUDED.last_error,a.last_error),error_count=a.error_count+CASE WHEN _stage='failed' THEN 1 ELSE 0 END,user_id=auth.uid(),page_host=EXCLUDED.page_host,user_agent=EXCLUDED.user_agent,updated_at=now()
 WHERE a.stage <> 'submitted';
END; $$;
REVOKE ALL ON FUNCTION public.upsert_checkout_attempt(uuid,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.upsert_checkout_attempt(uuid,jsonb) TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.order_exists(_ref text, _idem uuid) RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT EXISTS(SELECT 1 FROM public.orders WHERE order_ref=_ref AND idempotency_key=_idem); $$;
REVOKE ALL ON FUNCTION public.order_exists(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.order_exists(text,uuid) TO anon,authenticated,service_role;
DO $patch$
DECLARE def text;
BEGIN
 def := pg_get_functiondef('public.submit_order(jsonb,uuid)'::regprocedure);
 IF position('IF _food_count > 0 AND _food_count < 5 THEN' IN def)=0 OR position('IF _drink_count > 0 AND _drink_count < 6 THEN' IN def)=0 THEN RAISE EXCEPTION 'Unexpected submit_order definition'; END IF;
 def := replace(def,'IF _food_count > 0 AND _food_count < 5 THEN','IF _payload->>''fulfillment'' = ''Delivery'' AND _food_count > 0 AND _food_count < 5 THEN');
 def := replace(def,'IF _drink_count > 0 AND _drink_count < 6 THEN','IF _payload->>''fulfillment'' = ''Delivery'' AND _drink_count > 0 AND _drink_count < 6 THEN');
 def := replace(def,'  RETURN QUERY SELECT _ref, true;', '  IF NULLIF(_payload->>''attempt_key'', '''') IS NOT NULL THEN
    INSERT INTO public.checkout_attempts (attempt_key,stage,order_ref,user_id)
    VALUES ((_payload->>''attempt_key'')::uuid,''submitted'',_ref,auth.uid())
    ON CONFLICT (attempt_key) DO UPDATE SET stage=''submitted'',order_ref=_ref,updated_at=now();
  END IF;
  RETURN QUERY SELECT _ref, true;');
 EXECUTE def;
END; $patch$;