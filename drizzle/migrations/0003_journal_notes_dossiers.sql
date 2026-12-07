CREATE UNIQUE INDEX dossiers_id_user_id_unique ON public.dossiers (id, user_id);
CREATE TABLE public.notes_dossiers (
 id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
 dossier_id text NOT NULL,
 user_id uuid NOT NULL DEFAULT auth.uid(),
 auteur text NOT NULL DEFAULT '',
 contenu text NOT NULL CHECK (length(btrim(contenu)) > 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY (dossier_id, user_id) REFERENCES public.dossiers(id, user_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT ON public.notes_dossiers TO authenticated;
GRANT ALL ON public.notes_dossiers TO service_role;
ALTER TABLE public.notes_dossiers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own notes select" ON public.notes_dossiers FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Own notes insert" ON public.notes_dossiers FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND EXISTS (SELECT 1 FROM public.dossiers d WHERE d.id = dossier_id AND d.user_id = (select auth.uid())));
CREATE INDEX notes_dossiers_user_dossier_date_idx ON public.notes_dossiers(user_id, dossier_id, created_at DESC);
CREATE INDEX notes_dossiers_dossier_idx ON public.notes_dossiers(dossier_id, user_id);
CREATE FUNCTION public.restaurer_donnees_avec_notes(p_dossiers jsonb, p_traces jsonb, p_objectifs jsonb, p_notes jsonb) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_user_id uuid := (select auth.uid());
BEGIN
 IF v_user_id IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
 PERFORM public.restaurer_donnees(p_dossiers, p_traces, p_objectifs);
 INSERT INTO public.notes_dossiers(id, dossier_id, user_id, auteur, contenu, created_at)
 SELECT coalesce(x.id, gen_random_uuid()::text), x.dossier_id, v_user_id, coalesce(x.auteur, ''), x.contenu, coalesce(x.created_at, now())
 FROM jsonb_to_recordset(p_notes) AS x(id text, dossier_id text, auteur text, contenu text, created_at timestamptz);
END;
$$;
REVOKE ALL ON FUNCTION public.restaurer_donnees_avec_notes(jsonb,jsonb,jsonb,jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.restaurer_donnees_avec_notes(jsonb,jsonb,jsonb,jsonb) TO authenticated, service_role;