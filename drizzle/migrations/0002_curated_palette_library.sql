CREATE TABLE public.palettes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE, name text NOT NULL, description text NOT NULL DEFAULT '', colors jsonb NOT NULL DEFAULT '[]'::jsonb, display_order integer NOT NULL DEFAULT 0, active boolean NOT NULL DEFAULT true, starts_at timestamptz, ends_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.palettes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.palettes TO authenticated;
GRANT ALL ON public.palettes TO service_role;
ALTER TABLE public.palettes ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_active_palettes ON public.palettes FOR SELECT TO anon, authenticated USING (active AND (starts_at IS NULL OR starts_at <= now()) AND (ends_at IS NULL OR ends_at > now()));
CREATE POLICY admin_palettes ON public.palettes FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TABLE public.pattern_palette_mappings (
 pattern_id uuid NOT NULL REFERENCES public.patterns(id) ON DELETE CASCADE, palette_id uuid NOT NULL REFERENCES public.palettes(id) ON DELETE CASCADE, mapping jsonb NOT NULL DEFAULT '[]'::jsonb, PRIMARY KEY (pattern_id, palette_id)
);
GRANT SELECT ON public.pattern_palette_mappings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pattern_palette_mappings TO authenticated;
GRANT ALL ON public.pattern_palette_mappings TO service_role;
ALTER TABLE public.pattern_palette_mappings ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_visible_mappings ON public.pattern_palette_mappings FOR SELECT TO anon, authenticated USING (EXISTS (SELECT 1 FROM public.patterns p WHERE p.id = pattern_id AND p.published) AND EXISTS (SELECT 1 FROM public.palettes p WHERE p.id = palette_id AND p.active AND (p.starts_at IS NULL OR p.starts_at <= now()) AND (p.ends_at IS NULL OR p.ends_at > now())));
CREATE POLICY admin_palette_mappings ON public.pattern_palette_mappings FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE FUNCTION public.validate_palette() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE c jsonb; v jsonb;
BEGIN
 IF jsonb_typeof(NEW.colors) <> 'array' OR jsonb_array_length(NEW.colors) < 2 OR jsonb_array_length(NEW.colors) > 10 THEN RAISE EXCEPTION 'Palettes require 2–10 colours'; END IF;
 FOR c IN SELECT value FROM jsonb_array_elements(NEW.colors) LOOP
  IF COALESCE(c->>'name','') = '' OR COALESCE(c->>'hex','') !~ '^#[0-9A-Fa-f]{6}$' OR jsonb_typeof(c->'cmyk') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid palette colour'; END IF;
  IF jsonb_array_length(c->'cmyk') <> 4 THEN RAISE EXCEPTION 'CMYK requires four values'; END IF;
  FOR v IN SELECT value FROM jsonb_array_elements(c->'cmyk') LOOP
   IF jsonb_typeof(v) <> 'number' THEN RAISE EXCEPTION 'Invalid CMYK value'; END IF;
   IF v::text::numeric < 0 OR v::text::numeric > 100 THEN RAISE EXCEPTION 'CMYK must be 0–100'; END IF;
  END LOOP;
 END LOOP;
 IF NEW.starts_at IS NOT NULL AND NEW.ends_at IS NOT NULL AND NEW.ends_at <= NEW.starts_at THEN RAISE EXCEPTION 'End date must follow start date'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_palette BEFORE INSERT OR UPDATE ON public.palettes FOR EACH ROW EXECUTE FUNCTION public.validate_palette();