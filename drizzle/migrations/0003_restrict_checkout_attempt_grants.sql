REVOKE ALL ON TABLE public.checkout_attempts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.checkout_attempts TO authenticated;
GRANT UPDATE (contacted_at) ON public.checkout_attempts TO authenticated;
GRANT ALL ON public.checkout_attempts TO service_role;