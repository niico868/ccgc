-- Christmas treats on the website (requested 14 Dec 2026). Run AFTER steps 2 and 3
-- (christmas_lunches, holiday_pause). Safe to run more than once. Drops no data.
--
-- 1. Treats (black rum cake, pastelles, juice, chow chow and pepper, the package) can be
--    ordered at checkout, for any day from tomorrow up to Wednesday 23 December, or
--    together with a Christmas Lunch on Friday 18 December. They can't share an order
--    with salads, meals or juices. Mirrors treatBasketError in src/lib/christmas-lunch.ts.
-- 2. Treats have no delivery minimum: submit_order accepts a basket of treats only.
-- 3. Homepage banner wording: "Salad and meal orders are currently closed since
--    December 11. Order now for Monday, January 4." (still editable in Admin > Settings).

CREATE OR REPLACE FUNCTION public.validate_order_availability() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
 local_now timestamp := now() AT TIME ZONE 'America/Port_of_Spain';
 target date := NEW.required_fulfillment_date;
 pause_last date := date '2026-12-11';
 pause_reopen date := date '2027-01-03';
 week_count integer;
 menu_b boolean;
 it jsonb;
 product text;
 lunch_day date;
 xmas_day date;
 has_other boolean := false;
 has_treat boolean := false;
 treats_last date := date '2026-12-23';
BEGIN
 -- Edits that keep the items and date (status changes, marking done) are never blocked,
 -- so existing orders inside the break stay editable.
 IF TG_OP = 'UPDATE' AND NEW.items IS NOT DISTINCT FROM OLD.items
    AND NEW.required_fulfillment_date IS NOT DISTINCT FROM OLD.required_fulfillment_date THEN
  RETURN NEW;
 END IF;

 -- The Christmas lunch decides the date.
 FOR it IN SELECT value FROM jsonb_array_elements(NEW.items) LOOP
  product := coalesce(it->>'itemId', it->>'id', '');
  IF product LIKE 'xmas-treat-%' OR it->>'category' = 'treat' THEN
   has_treat := true;
  ELSIF product LIKE 'xmas-lunch-%' OR it->>'category' = 'christmas' THEN
   lunch_day := CASE product WHEN 'xmas-lunch-2026-12-18' THEN date '2026-12-18' END;
   IF lunch_day IS NULL THEN RAISE EXCEPTION 'This Christmas lunch is no longer on the menu'; END IF;
   xmas_day := lunch_day;
  ELSE
   has_other := true;
  END IF;
 END LOOP;

 IF NEW.fulfillment = 'Pickup' AND coalesce(NEW.pickup_location,'') NOT IN ('Trincity (2 PM to 5 PM)','St. Clair (11 AM to 1 PM)') THEN RAISE EXCEPTION 'Choose Trincity or St. Clair for pickup'; END IF;

 -- Christmas treats: no salads, meals or juices in the same order.
 IF has_treat AND has_other THEN
  RAISE EXCEPTION 'Christmas treats can''t share an order with salads, meals or juices. Please place them as two orders';
 END IF;

 IF xmas_day IS NOT NULL THEN
  IF target IS DISTINCT FROM xmas_day THEN RAISE EXCEPTION 'Your Christmas lunch is for %', to_char(xmas_day, 'FMDay FMDD FMMonth'); END IF;
  IF target < local_now::date OR (target = local_now::date AND local_now::time >= time '08:00') THEN
   RAISE EXCEPTION 'Orders for % are closed', to_char(xmas_day, 'FMDay FMDD FMMonth');
  END IF;
  IF has_other THEN
   RAISE EXCEPTION 'Only the Christmas Lunch is made on %. Salads and meals are back from Monday 4 January', to_char(xmas_day, 'FMDay FMDD FMMonth');
  END IF;
  RETURN NEW;
 END IF;

 -- Treats on their own: any day from tomorrow up to 23 December. Cathy confirms the time.
 IF has_treat THEN
  IF target IS NULL OR target <= local_now::date OR target > treats_last THEN
   RAISE EXCEPTION 'Choose a day for your Christmas treats, up to Wednesday 23 December';
  END IF;
  RETURN NEW;
 END IF;

 IF target > pause_last AND target < pause_reopen THEN
  RAISE EXCEPTION 'Salads and meals are on a holiday break. Choose Monday 4 January or later';
 END IF;
 IF target IS NULL OR extract(isodow FROM target) NOT IN (1,3,5) OR target < local_now::date OR target > (local_now::date + interval '6 months')::date THEN
  RAISE EXCEPTION 'Choose an available Monday, Wednesday or Friday within six months';
 END IF;
 IF target = local_now::date AND local_now::time >= time '08:00' THEN RAISE EXCEPTION 'Same-day orders close at 8 AM Trinidad time'; END IF;
 week_count := ((target - (extract(isodow FROM target)::int - 1)) - date '2026-10-19') / 7;
 menu_b := mod(mod(week_count,2)+2,2) = 1;
 FOR it IN SELECT value FROM jsonb_array_elements(NEW.items) LOOP
  product := coalesce(it->>'itemId',it->>'id','');
  IF it->>'category' = 'meal' OR product LIKE 'meal-%' THEN
   IF (menu_b AND product NOT IN ('meal-zesty-herb-bowl','meal-mediterranean-mex-bowl','meal-moroccan-chicken-couscous')) OR
      (NOT menu_b AND product NOT IN ('meal-quinoa-chow-mein','meal-sweet-potato-basil','meal-cumin-basmati-tandoori','meal-roasted-veg-thai-butter')) THEN
    RAISE EXCEPTION 'Meal unavailable for the selected menu week';
   END IF;
  END IF;
 END LOOP;
 RETURN NEW;
END; $$;

-- Let a basket of treats only through submit_order (edits the live definition in place).
DO $patch$
DECLARE def text;
BEGIN
 def := pg_get_functiondef('public.submit_order(jsonb,uuid)'::regprocedure);
 IF position('AND _drink_count = 0 AND NOT EXISTS' IN def) > 0 THEN
  RAISE NOTICE 'submit_order already accepts Christmas treats';
 ELSIF position('IF _food_count = 0 AND _drink_count = 0 THEN' IN def) = 0 THEN
  RAISE EXCEPTION 'Unexpected submit_order definition: empty-basket check not found';
 ELSE
  def := replace(def, 'IF _food_count = 0 AND _drink_count = 0 THEN',
   'IF _food_count = 0 AND _drink_count = 0 AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_items) AS t WHERE t->>''category'' = ''treat'') THEN');
  EXECUTE def;
 END IF;
END; $patch$;

-- Homepage banner wording. {day} is the close date without the weekday ("December 11").
UPDATE public.site_settings
SET value = value || jsonb_build_object('closed_message', 'Salad and meal orders are currently closed since {day}. Order now for {reopen}.')
WHERE key = 'order_banner';
