DROP POLICY IF EXISTS "read active templates" ON public.epaper_templates;

DROP POLICY IF EXISTS "read single public epaper settings" ON public.epaper_settings;
CREATE POLICY "admin read epaper settings" ON public.epaper_settings
  FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()) AND public.has_permission(auth.uid(), 'epaper'));

REVOKE SELECT ON public.epaper_templates FROM anon;
REVOKE SELECT ON public.epaper_settings FROM anon;