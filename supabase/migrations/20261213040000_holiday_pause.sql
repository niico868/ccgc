-- Holiday changes (requested 12 Dec 2026). Safe to run more than once. Drops no data.
--
-- 1. Christmas lunch is Friday 18 December only: the Christmas Eve Lunch (24 Dec) is gone.
-- 2. Salads, meals and juices: last delivery Friday 11 December. Nothing can be ordered
--    for 12 December to 2 January; the first order day back is Monday 4 January.
--    Friday 18 December takes the Christmas Lunch only.
--    Mirrors SALAD_PAUSE in src/lib/fulfillment.ts. Change both together.
-- 3. Homepage banner: closed off on Friday 11 December, reopen 3 January.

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
  IF product LIKE 'xmas-lunch-%' OR it->>'category' = 'christmas' THEN
   lunch_day := CASE product WHEN 'xmas-lunch-2026-12-18' THEN date '2026-12-18' END;
   IF lunch_day IS NULL THEN RAISE EXCEPTION 'This Christmas lunch is no longer on the menu'; END IF;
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
  IF has_other THEN
   RAISE EXCEPTION 'Only the Christmas Lunch is made on %. Salads and meals are back from Monday 4 January', to_char(xmas_day, 'FMDay FMDD FMMonth');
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

-- Homepage banner (live value; admins can still edit it in Admin > Settings).
INSERT INTO public.site_settings (key, value)
VALUES ('order_banner', jsonb_build_object(
  'enabled', true,
  'close_date', '2026-12-11',
  'message', 'Salad and meal orders close off on {date}. Get yours in early!',
  'reopen_date', '2027-01-03',
  'closed_message', 'Salad and meal orders closed off on {date}. Order now for {reopen}.'
))
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Check afterwards (read-only): orders already placed inside the break or for the old Christmas Eve Lunch.
-- SELECT order_ref, customer_name, required_fulfillment_date, simple_status
-- FROM public.orders
-- WHERE (required_fulfillment_date > '2026-12-11' AND required_fulfillment_date < '2027-01-03')
--    OR items::text LIKE '%xmas-lunch-2026-12-24%'
-- ORDER BY required_fulfillment_date;
