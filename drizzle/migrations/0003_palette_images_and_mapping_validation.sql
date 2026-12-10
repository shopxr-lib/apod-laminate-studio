ALTER TABLE public.palettes ADD COLUMN image_url text;
CREATE FUNCTION public.validate_palette_mapping() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p jsonb; n integer; c jsonb;
BEGIN
 SELECT layers INTO p FROM public.patterns WHERE id = NEW.pattern_id;
 SELECT colors INTO c FROM public.palettes WHERE id = NEW.palette_id;
 IF jsonb_typeof(NEW.mapping) <> 'array' OR jsonb_array_length(NEW.mapping) <> jsonb_array_length(p) THEN RAISE EXCEPTION 'Map every pattern area'; END IF;
 FOR n IN 0..jsonb_array_length(NEW.mapping)-1 LOOP
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(c) color WHERE color->>'id' = NEW.mapping->>n) THEN RAISE EXCEPTION 'Mapping references an unavailable palette colour'; END IF;
 END LOOP;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_palette_mapping BEFORE INSERT OR UPDATE ON public.pattern_palette_mappings FOR EACH ROW EXECUTE FUNCTION public.validate_palette_mapping();
CREATE FUNCTION public.preserve_mapped_palette_colors() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.pattern_palette_mappings m CROSS JOIN LATERAL jsonb_array_elements_text(m.mapping) v WHERE m.palette_id = NEW.id AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(NEW.colors) c WHERE c->>'id' = v.value)) THEN RAISE EXCEPTION 'Update pattern mappings before removing a mapped colour'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER preserve_mapped_palette_colors BEFORE UPDATE ON public.palettes FOR EACH ROW EXECUTE FUNCTION public.preserve_mapped_palette_colors();