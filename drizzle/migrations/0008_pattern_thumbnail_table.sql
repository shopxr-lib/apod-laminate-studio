CREATE TABLE public.pattern_thumbnails (
 pattern_id uuid PRIMARY KEY REFERENCES public.patterns(id) ON DELETE CASCADE,
 jpg text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pattern_thumbnails TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pattern_thumbnails TO authenticated;
GRANT ALL ON public.pattern_thumbnails TO service_role;
ALTER TABLE public.pattern_thumbnails ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_published_thumbs ON public.pattern_thumbnails FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.patterns p WHERE p.id = pattern_id AND p.published));
CREATE POLICY admin_thumbs ON public.pattern_thumbnails FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
COMMENT ON COLUMN public.patterns.thumbnail_url IS 'DEPRECATED: thumbnails live in pattern_thumbnails';
DROP POLICY IF EXISTS "thumbs_public_read" ON storage.objects;
DROP POLICY IF EXISTS "thumbs_admin_insert" ON storage.objects;
DROP POLICY IF EXISTS "thumbs_admin_update" ON storage.objects;
DROP POLICY IF EXISTS "thumbs_admin_delete" ON storage.objects;