CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own profile select" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);
CREATE POLICY "Own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name) VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.dossiers (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  created_at timestamptz NOT NULL DEFAULT now(),
  nom text NOT NULL,
  prenom text NOT NULL,
  telephone text NOT NULL,
  objet text NOT NULL,
  montant_demande numeric NOT NULL CHECK (montant_demande > 0),
  montant_valide numeric,
  statut text NOT NULL DEFAULT 'En attente de montage' CHECK (statut IN ('En attente de montage','Dossiers montés','En attente au comité','Validés, en attente de décaissement','Dossiers décaissés')),
  mois_suivi text NOT NULL CHECK (mois_suivi ~ '^\d{4}-\d{2}$'),
  est_reporte boolean NOT NULL DEFAULT false
);
CREATE INDEX dossiers_mois_idx ON public.dossiers (mois_suivi);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dossiers TO authenticated;
GRANT ALL ON public.dossiers TO service_role;
ALTER TABLE public.dossiers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth select" ON public.dossiers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth insert" ON public.dossiers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth update" ON public.dossiers FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth delete" ON public.dossiers FOR DELETE TO authenticated USING (true);

CREATE TABLE public.traces_reports (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  dossier_id text NOT NULL,
  mois_quitte text NOT NULL,
  statut_au_depart text NOT NULL,
  montant_demande numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX traces_mois_idx ON public.traces_reports (mois_quitte);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.traces_reports TO authenticated;
GRANT ALL ON public.traces_reports TO service_role;
ALTER TABLE public.traces_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth select" ON public.traces_reports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth insert" ON public.traces_reports FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth update" ON public.traces_reports FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth delete" ON public.traces_reports FOR DELETE TO authenticated USING (true);

CREATE TABLE public.objectifs (
  mois text PRIMARY KEY,
  montant_objectif numeric NOT NULL CHECK (montant_objectif > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.objectifs TO authenticated;
GRANT ALL ON public.objectifs TO service_role;
ALTER TABLE public.objectifs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth select" ON public.objectifs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth insert" ON public.objectifs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth update" ON public.objectifs FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth delete" ON public.objectifs FOR DELETE TO authenticated USING (true);