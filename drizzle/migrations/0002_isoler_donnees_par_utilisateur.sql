ALTER TABLE public.dossiers
  ADD COLUMN user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.traces_reports
  ADD COLUMN user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE public.objectifs
  ADD COLUMN user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE DEFAULT auth.uid();

UPDATE public.dossiers
SET user_id = (SELECT id FROM public.profiles ORDER BY created_at, id LIMIT 1)
WHERE user_id IS NULL;

UPDATE public.traces_reports t
SET user_id = COALESCE(
  (SELECT d.user_id FROM public.dossiers d WHERE d.id = t.dossier_id),
  (SELECT id FROM public.profiles ORDER BY created_at, id LIMIT 1)
)
WHERE t.user_id IS NULL;

UPDATE public.objectifs
SET user_id = (SELECT id FROM public.profiles ORDER BY created_at, id LIMIT 1)
WHERE user_id IS NULL;

ALTER TABLE public.dossiers ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE public.traces_reports ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE public.objectifs ALTER COLUMN user_id SET NOT NULL;

CREATE INDEX dossiers_user_id_idx ON public.dossiers(user_id);
CREATE INDEX traces_reports_user_id_idx ON public.traces_reports(user_id);

ALTER TABLE public.objectifs DROP CONSTRAINT objectifs_pkey;
ALTER TABLE public.objectifs ADD PRIMARY KEY (user_id, mois);

DROP POLICY "Auth select" ON public.dossiers;
DROP POLICY "Auth insert" ON public.dossiers;
DROP POLICY "Auth update" ON public.dossiers;
DROP POLICY "Auth delete" ON public.dossiers;
CREATE POLICY "Own dossiers select" ON public.dossiers FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Own dossiers insert" ON public.dossiers FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own dossiers update" ON public.dossiers FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own dossiers delete" ON public.dossiers FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY "Auth select" ON public.traces_reports;
DROP POLICY "Auth insert" ON public.traces_reports;
DROP POLICY "Auth update" ON public.traces_reports;
DROP POLICY "Auth delete" ON public.traces_reports;
CREATE POLICY "Own traces select" ON public.traces_reports FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Own traces insert" ON public.traces_reports FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own traces update" ON public.traces_reports FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own traces delete" ON public.traces_reports FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY "Auth select" ON public.objectifs;
DROP POLICY "Auth insert" ON public.objectifs;
DROP POLICY "Auth update" ON public.objectifs;
DROP POLICY "Auth delete" ON public.objectifs;
CREATE POLICY "Own objectifs select" ON public.objectifs FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Own objectifs insert" ON public.objectifs FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own objectifs update" ON public.objectifs FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own objectifs delete" ON public.objectifs FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.effacer_donnees()
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE v_user_id uuid := (select auth.uid());
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
  DELETE FROM public.traces_reports WHERE user_id = v_user_id;
  DELETE FROM public.dossiers WHERE user_id = v_user_id;
  DELETE FROM public.objectifs WHERE user_id = v_user_id;
END
$function$;

CREATE OR REPLACE FUNCTION public.reporter_dossier(p_id text)
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE v_user_id uuid := (select auth.uid());
DECLARE d public.dossiers%ROWTYPE;
DECLARE suivant text;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
  SELECT * INTO d FROM public.dossiers WHERE id = p_id AND user_id = v_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Dossier introuvable'; END IF;
  IF d.statut NOT IN ('En attente de montage','Dossiers montés','En attente au comité') THEN
    RAISE EXCEPTION 'Ce statut ne permet pas le report';
  END IF;
  suivant := to_char(to_date(d.mois_suivi || '-01', 'YYYY-MM-DD') + interval '1 month', 'YYYY-MM');
  IF to_char(now(), 'YYYY-MM') < suivant THEN RAISE EXCEPTION 'Report possible à partir du 1er jour du mois suivant'; END IF;
  INSERT INTO public.traces_reports (dossier_id, mois_quitte, statut_au_depart, montant_demande, user_id)
  VALUES (d.id, d.mois_suivi, d.statut, d.montant_demande, v_user_id);
  UPDATE public.dossiers SET mois_suivi = suivant, est_reporte = true WHERE id = d.id AND user_id = v_user_id;
END
$function$;

CREATE OR REPLACE FUNCTION public.restaurer_donnees(p_dossiers jsonb, p_traces jsonb, p_objectifs jsonb)
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE v_user_id uuid := (select auth.uid());
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
  DELETE FROM public.traces_reports WHERE user_id = v_user_id;
  DELETE FROM public.dossiers WHERE user_id = v_user_id;
  DELETE FROM public.objectifs WHERE user_id = v_user_id;

  INSERT INTO public.dossiers (id, created_at, nom, prenom, telephone, objet, montant_demande, montant_valide, statut, mois_suivi, est_reporte, user_id)
  SELECT x.id, COALESCE(x.created_at, now()), x.nom, x.prenom, x.telephone, x.objet, x.montant_demande, x.montant_valide,
    COALESCE(x.statut, 'En attente de montage'), x.mois_suivi, COALESCE(x.est_reporte, false), v_user_id
  FROM jsonb_to_recordset(p_dossiers) AS x(
    id text, created_at timestamptz, nom text, prenom text, telephone text, objet text,
    montant_demande numeric, montant_valide numeric, statut text, mois_suivi text, est_reporte boolean
  );

  INSERT INTO public.traces_reports (id, dossier_id, mois_quitte, statut_au_depart, montant_demande, created_at, user_id)
  SELECT COALESCE(x.id, gen_random_uuid()::text), x.dossier_id, x.mois_quitte, x.statut_au_depart,
    COALESCE(x.montant_demande, 0), COALESCE(x.created_at, now()), v_user_id
  FROM jsonb_to_recordset(p_traces) AS x(
    id text, dossier_id text, mois_quitte text, statut_au_depart text, montant_demande numeric, created_at timestamptz
  );

  INSERT INTO public.objectifs (mois, montant_objectif, user_id)
  SELECT x.mois, x.montant_objectif, v_user_id
  FROM jsonb_to_recordset(p_objectifs) AS x(mois text, montant_objectif numeric);
END
$function$;