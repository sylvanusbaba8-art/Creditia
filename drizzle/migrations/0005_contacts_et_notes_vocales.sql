ALTER TABLE public.dossiers ADD COLUMN urgence_nom text, ADD COLUMN urgence_prenom text, ADD COLUMN urgence_telephone text;
CREATE TABLE public.cautions (
 id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
 dossier_id text NOT NULL,
 user_id uuid NOT NULL DEFAULT auth.uid(),
 nom text NOT NULL,
 prenom text NOT NULL,
 telephone text NOT NULL,
 FOREIGN KEY(dossier_id,user_id) REFERENCES public.dossiers(id,user_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cautions TO authenticated;
GRANT ALL ON public.cautions TO service_role;
ALTER TABLE public.cautions ENABLE ROW LEVEL SECURITY;
CREATE INDEX cautions_user_dossier_idx ON public.cautions(user_id,dossier_id);
CREATE INDEX cautions_dossier_idx ON public.cautions(dossier_id);
CREATE POLICY "Own cautions select" ON public.cautions FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE POLICY "Own cautions insert" ON public.cautions FOR INSERT TO authenticated WITH CHECK(user_id=(select auth.uid()) AND EXISTS(SELECT 1 FROM public.dossiers d WHERE d.id=dossier_id AND d.user_id=(select auth.uid())));
CREATE POLICY "Own cautions update" ON public.cautions FOR UPDATE TO authenticated USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()));
CREATE POLICY "Own cautions delete" ON public.cautions FOR DELETE TO authenticated USING(user_id=(select auth.uid()));
ALTER TABLE public.notes_dossiers ADD COLUMN audio_base64 text, ADD COLUMN audio_type text;
ALTER TABLE public.notes_dossiers ADD CONSTRAINT notes_audio_valid CHECK ((audio_base64 IS NULL AND audio_type IS NULL) OR (length(audio_base64) BETWEEN 1 AND 6990508 AND audio_base64 ~ '^[A-Za-z0-9+/]+={0,2}$' AND audio_type IN ('audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-wav')));
CREATE OR REPLACE FUNCTION public.enregistrer_dossier_contacts(p_dossier jsonb, p_cautions jsonb, p_id text DEFAULT NULL)
RETURNS text LANGUAGE plpgsql SET search_path=public AS $$
DECLARE uid uuid:=(select auth.uid()); did text;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
 IF p_id IS NULL THEN
 INSERT INTO public.dossiers(nom,prenom,telephone,quartier_village,objet,montant_demande,montant_valide,statut,mois_suivi,urgence_nom,urgence_prenom,urgence_telephone,user_id)
 VALUES(p_dossier->>'nom',p_dossier->>'prenom',p_dossier->>'telephone',nullif(p_dossier->>'quartier_village',''),p_dossier->>'objet',(p_dossier->>'montant_demande')::numeric,(p_dossier->>'montant_valide')::numeric,p_dossier->>'statut',p_dossier->>'mois_suivi',nullif(p_dossier->>'urgence_nom',''),nullif(p_dossier->>'urgence_prenom',''),nullif(p_dossier->>'urgence_telephone',''),uid) RETURNING id INTO did;
 ELSE
 UPDATE public.dossiers SET nom=p_dossier->>'nom',prenom=p_dossier->>'prenom',telephone=p_dossier->>'telephone',quartier_village=nullif(p_dossier->>'quartier_village',''),objet=p_dossier->>'objet',montant_demande=(p_dossier->>'montant_demande')::numeric,montant_valide=(p_dossier->>'montant_valide')::numeric,statut=p_dossier->>'statut',urgence_nom=nullif(p_dossier->>'urgence_nom',''),urgence_prenom=nullif(p_dossier->>'urgence_prenom',''),urgence_telephone=nullif(p_dossier->>'urgence_telephone','') WHERE id=p_id AND user_id=uid RETURNING id INTO did;
 IF did IS NULL THEN RAISE EXCEPTION 'Dossier introuvable'; END IF;
 END IF;
 DELETE FROM public.cautions WHERE dossier_id=did AND user_id=uid;
 INSERT INTO public.cautions(id,dossier_id,user_id,nom,prenom,telephone)
 SELECT coalesce(nullif(x.id,''),gen_random_uuid()::text),did,uid,x.nom,x.prenom,x.telephone FROM jsonb_to_recordset(p_cautions) x(id text,nom text,prenom text,telephone text);
 RETURN did;
END $$;
REVOKE ALL ON FUNCTION public.enregistrer_dossier_contacts(jsonb,jsonb,text) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.enregistrer_dossier_contacts(jsonb,jsonb,text) TO authenticated;
CREATE OR REPLACE FUNCTION public.restaurer_donnees(p_dossiers jsonb,p_traces jsonb,p_objectifs jsonb)
RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE v_user_id uuid:=(select auth.uid());
BEGIN
 IF v_user_id IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
 DELETE FROM public.traces_reports WHERE user_id=v_user_id;
 DELETE FROM public.dossiers WHERE user_id=v_user_id;
 DELETE FROM public.objectifs WHERE user_id=v_user_id;
 INSERT INTO public.dossiers(id,created_at,nom,prenom,telephone,objet,montant_demande,montant_valide,statut,mois_suivi,est_reporte,user_id,quartier_village,urgence_nom,urgence_prenom,urgence_telephone)
 SELECT x.id,coalesce(x.created_at,now()),x.nom,x.prenom,x.telephone,x.objet,x.montant_demande,x.montant_valide,coalesce(x.statut,'En attente de montage'),x.mois_suivi,coalesce(x.est_reporte,false),v_user_id,nullif(btrim(x.quartier_village),''),x.urgence_nom,x.urgence_prenom,x.urgence_telephone
 FROM jsonb_to_recordset(p_dossiers) x(id text,created_at timestamptz,nom text,prenom text,telephone text,objet text,montant_demande numeric,montant_valide numeric,statut text,mois_suivi text,est_reporte boolean,quartier_village text,urgence_nom text,urgence_prenom text,urgence_telephone text);
 INSERT INTO public.cautions(id,dossier_id,user_id,nom,prenom,telephone)
 SELECT coalesce(nullif(c->>'id',''),gen_random_uuid()::text),d->>'id',v_user_id,c->>'nom',c->>'prenom',c->>'telephone'
 FROM jsonb_array_elements(p_dossiers) d CROSS JOIN LATERAL jsonb_array_elements(coalesce(d->'cautions','[]'::jsonb)) c;
 INSERT INTO public.traces_reports(id,dossier_id,mois_quitte,statut_au_depart,montant_demande,created_at,user_id)
 SELECT coalesce(x.id,gen_random_uuid()::text),x.dossier_id,x.mois_quitte,x.statut_au_depart,coalesce(x.montant_demande,0),coalesce(x.created_at,now()),v_user_id FROM jsonb_to_recordset(p_traces) x(id text,dossier_id text,mois_quitte text,statut_au_depart text,montant_demande numeric,created_at timestamptz);
 INSERT INTO public.objectifs(mois,montant_objectif,user_id) SELECT x.mois,x.montant_objectif,v_user_id FROM jsonb_to_recordset(p_objectifs) x(mois text,montant_objectif numeric);
END $$;
CREATE OR REPLACE FUNCTION public.restaurer_donnees_avec_notes(p_dossiers jsonb,p_traces jsonb,p_objectifs jsonb,p_notes jsonb)
RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE v_user_id uuid:=(select auth.uid());
BEGIN
 IF v_user_id IS NULL THEN RAISE EXCEPTION 'Non authentifié'; END IF;
 PERFORM public.restaurer_donnees(p_dossiers,p_traces,p_objectifs);
 INSERT INTO public.notes_dossiers(id,dossier_id,user_id,auteur,contenu,created_at,audio_base64,audio_type)
 SELECT coalesce(x.id,gen_random_uuid()::text),x.dossier_id,v_user_id,coalesce(x.auteur,''),coalesce(x.contenu,''),coalesce(x.created_at,now()),x.audio_base64,x.audio_type
 FROM jsonb_to_recordset(p_notes) x(id text,dossier_id text,auteur text,contenu text,created_at timestamptz,audio_base64 text,audio_type text);
END $$;