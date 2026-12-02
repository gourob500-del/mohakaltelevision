DROP POLICY IF EXISTS "read templates" ON public.epaper_templates;
CREATE POLICY "read active templates" ON public.epaper_templates
  FOR SELECT TO anon, authenticated
  USING (is_active);

DROP POLICY IF EXISTS "read epaper settings" ON public.epaper_settings;
CREATE POLICY "read single public epaper settings" ON public.epaper_settings
  FOR SELECT TO anon, authenticated
  USING (id = 1);

DROP POLICY IF EXISTS "media_bucket_select" ON storage.objects;
CREATE POLICY "media_bucket_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'media'
    AND (owner = auth.uid() OR public.is_admin(auth.uid()))
  );