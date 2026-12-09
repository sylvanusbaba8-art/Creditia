ALTER TABLE public.dossiers ADD COLUMN quartier_village text;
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

  INSERT INTO public.dossiers (id, created_at, nom, prenom, telephone, objet, montant_demande, montant_valide, statut, mois_suivi, est_reporte, user_id, quartier_village)
  SELECT x.id, COALESCE(x.created_at, now()), x.nom, x.prenom, x.telephone, x.objet, x.montant_demande, x.montant_valide,
    COALESCE(x.statut, 'En attente de montage'), x.mois_suivi, COALESCE(x.est_reporte, false), v_user_id, NULLIF(btrim(x.quartier_village), '')
  FROM jsonb_to_recordset(p_dossiers) AS x(
    id text, created_at timestamptz, nom text, prenom text, telephone text, objet text,
    montant_demande numeric, montant_valide numeric, statut text, mois_suivi text, est_reporte boolean, quartier_village text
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