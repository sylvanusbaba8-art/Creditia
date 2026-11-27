CREATE OR REPLACE FUNCTION public.reporter_dossier(p_id text)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE d public.dossiers%ROWTYPE;
DECLARE suivant text;
BEGIN
  IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
  SELECT * INTO d FROM public.dossiers WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Dossier introuvable'; END IF;
  IF d.statut NOT IN ('En attente de montage','Dossiers montés','En attente au comité') THEN
    RAISE EXCEPTION 'Ce statut ne permet pas le report';
  END IF;
  suivant := to_char(to_date(d.mois_suivi || '-01', 'YYYY-MM-DD') + interval '1 month', 'YYYY-MM');
  IF to_char(now(), 'YYYY-MM') < suivant THEN RAISE EXCEPTION 'Report possible à partir du 1er jour du mois suivant'; END IF;
  INSERT INTO public.traces_reports (dossier_id, mois_quitte, statut_au_depart, montant_demande)
  VALUES (d.id, d.mois_suivi, d.statut, d.montant_demande);
  UPDATE public.dossiers SET mois_suivi = suivant, est_reporte = true WHERE id = d.id;
END $$;

CREATE OR REPLACE FUNCTION public.effacer_donnees()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
  DELETE FROM public.traces_reports WHERE true;
  DELETE FROM public.dossiers WHERE true;
  DELETE FROM public.objectifs WHERE true;
END $$;

CREATE OR REPLACE FUNCTION public.restaurer_donnees(p_dossiers jsonb, p_traces jsonb, p_objectifs jsonb)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
  DELETE FROM public.traces_reports WHERE true;
  DELETE FROM public.dossiers WHERE true;
  DELETE FROM public.objectifs WHERE true;
  INSERT INTO public.dossiers SELECT * FROM jsonb_populate_recordset(NULL::public.dossiers, p_dossiers);
  INSERT INTO public.traces_reports SELECT * FROM jsonb_populate_recordset(NULL::public.traces_reports, p_traces);
  INSERT INTO public.objectifs SELECT * FROM jsonb_populate_recordset(NULL::public.objectifs, p_objectifs);
END $$;

REVOKE EXECUTE ON FUNCTION public.reporter_dossier(text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.effacer_donnees() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.restaurer_donnees(jsonb, jsonb, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reporter_dossier(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.effacer_donnees() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.restaurer_donnees(jsonb, jsonb, jsonb) TO authenticated, service_role;