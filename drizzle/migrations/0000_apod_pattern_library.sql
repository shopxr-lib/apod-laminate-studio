CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_role_read ON public.user_roles FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
CREATE TABLE public.patterns (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text UNIQUE NOT NULL, name text NOT NULL, code text UNIQUE NOT NULL, description text NOT NULL DEFAULT '', layers jsonb NOT NULL, display_url text, display_svg text, published boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.patterns TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.patterns TO authenticated;
GRANT ALL ON public.patterns TO service_role;
ALTER TABLE public.patterns ENABLE ROW LEVEL SECURITY;
CREATE POLICY published_patterns ON public.patterns FOR SELECT TO anon,authenticated USING(published);
CREATE POLICY admin_patterns ON public.patterns FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE TABLE public.pattern_masters (pattern_id uuid PRIMARY KEY REFERENCES public.patterns(id) ON DELETE CASCADE, storage_path text NOT NULL);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pattern_masters TO authenticated;
GRANT ALL ON public.pattern_masters TO service_role;
ALTER TABLE public.pattern_masters ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_masters ON public.pattern_masters FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE POLICY admin_storage ON storage.objects FOR ALL TO authenticated USING(bucket_id='apod-masters' AND public.has_role(auth.uid(),'admin')) WITH CHECK(bucket_id='apod-masters' AND public.has_role(auth.uid(),'admin'));
INSERT INTO public.patterns(slug,name,code,description,layers,display_url) VALUES
('floral-grid','Floral Grid','APOD-GEO-001','Botanical forms meet the quiet rhythm of a geometric grid.','[{"name":"Base","color":"#2B1D1B"},{"name":"Motif 1","color":"#89A9C8"},{"name":"Motif 2","color":"#65161C"},{"name":"Motif 3","color":"#F4EDC7"},{"name":"Motif 4","color":"#726658"}]','/__l5e/assets-v1/089d1561-baf0-476f-b75f-cf85656d3023/floral-grid-display.svg'),
('whampoa','Whampoa','APOD-GEO-002','An intricate composition of heritage-inspired geometry and soft tonal movement.','[{"name":"Base","color":"#FFFFFF"},{"name":"Tone 1","color":"#95AFAC"},{"name":"Tone 2","color":"#EEEDEE"},{"name":"Tone 3","color":"#CCC5C0"},{"name":"Tone 4","color":"#4B615D"}]','/__l5e/assets-v1/a32ea169-f24e-4024-9def-6ceb000a7088/whampoa-display.svg');