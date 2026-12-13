-- Christmas lunches: Christmas Lunch (Fri 18 Dec 2026) and Christmas Eve Lunch (Thu 24 Dec 2026).
-- Safe to run more than once. Changes two existing functions; drops no data.
--
-- 1. The order check now accepts a Christmas lunch on its own day only. 24 December is a
--    Thursday, so that day takes Christmas Eve Lunch orders and nothing else.
-- 2. submit_order counts Christmas lunches as food (same delivery minimum and loyalty points).

CREATE OR REPLACE FUNCTION public.validate_order_availability() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
 local_now timestamp := now() AT TIME ZONE 'America/Port_of_Spain';
 target date := NEW.required_fulfillment_date;
 week_count integer;
 menu_b boolean;
 it jsonb;
 product text;
 lunch_day date;
 xmas_day date;
 has_other boolean := false;
BEGIN
 -- Christmas lunches decide the date.
 FOR it IN SELECT value FROM jsonb_array_elements(NEW.items) LOOP
  product := coalesce(it->>'itemId', it->>'id', '');
  IF product LIKE 'xmas-lunch-%' OR it->>'category' = 'christmas' THEN
   lunch_day := CASE product
     WHEN 'xmas-lunch-2026-12-18' THEN date '2026-12-18'
     WHEN 'xmas-lunch-2026-12-24' THEN date '2026-12-24'
   END;
   IF lunch_day IS NULL THEN RAISE EXCEPTION 'This Christmas lunch is no longer on the menu'; END IF;
   IF xmas_day IS NOT NULL AND xmas_day <> lunch_day THEN
    RAISE EXCEPTION 'Christmas Lunch and Christmas Eve Lunch are made on different days. Please place two orders';
   END IF;
   xmas_day := lunch_day;
  ELSE
   has_other := true;
  END IF;
 END LOOP;

 IF NEW.fulfillment = 'Pickup' AND coalesce(NEW.pickup_location,'') NOT IN ('Trincity (2 PM to 5 PM)','St. Clair (11 AM to 1 PM)') THEN RAISE EXCEPTION 'Choose Trincity or St. Clair for pickup'; END IF;

 IF xmas_day IS NOT NULL THEN
  IF target IS DISTINCT FROM xmas_day THEN RAISE EXCEPTION 'Your Christmas lunch is for %', to_char(xmas_day, 'FMDay FMDD FMMonth'); END IF;
  IF target < local_now::date OR (target = local_now::date AND local_now::time >= time '08:00') THEN
   RAISE EXCEPTION 'Orders for % are closed', to_char(xmas_day, 'FMDay FMDD FMMonth');
  END IF;
  IF extract(isodow FROM target) NOT IN (1,3,5) THEN
   IF has_other THEN RAISE EXCEPTION 'Only the Christmas Eve Lunch is made on Thursday 24 December'; END IF;
   RETURN NEW;
  END IF;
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

-- Count Christmas lunches as food in submit_order (edits the live definition in place).
DO $patch$
DECLARE def text;
BEGIN
 def := pg_get_functiondef('public.submit_order(jsonb,uuid)'::regprocedure);
 IF position('IN (''salad'',''meal'',''christmas'')' IN def) > 0 THEN
  RAISE NOTICE 'submit_order already counts Christmas lunches';
 ELSIF position('IN (''salad'',''meal'')' IN def) = 0 THEN
  RAISE EXCEPTION 'Unexpected submit_order definition: food count not found';
 ELSE
  def := replace(def, 'IN (''salad'',''meal'')', 'IN (''salad'',''meal'',''christmas'')');
  EXECUTE def;
 END IF;
END; $patch$;
