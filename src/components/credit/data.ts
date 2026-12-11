import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Dossier, Objectif, Trace } from "@/lib/credit";

export const donneesQuery = queryOptions({
  queryKey: ["donnees"],
  queryFn: async () => {
    const [d, t, o] = await Promise.all([
      supabase.from("dossiers").select("*,cautions(id,nom,prenom,telephone)").order("created_at", { ascending: false }).range(0, 4999),
      supabase.from("traces_reports").select("*").order("created_at", { ascending: false }).range(0, 4999),
      supabase.from("objectifs").select("*").order("mois").range(0, 999),
    ]);
    const err = d.error ?? t.error ?? o.error;
    if (err) throw new Error(err.message);
    return {
      dossiers: (d.data ?? []).map((x) => ({ ...x, montant_demande: Number(x.montant_demande), montant_valide: x.montant_valide == null ? null : Number(x.montant_valide) })) as Dossier[],
      traces: (t.data ?? []).map((x) => ({ ...x, montant_demande: Number(x.montant_demande) })) as Trace[],
      objectifs: (o.data ?? []).map((x) => ({ ...x, montant_objectif: Number(x.montant_objectif) })) as Objectif[],
    };
  },
});

export function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["donnees"] });
}
