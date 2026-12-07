import { useQuery, useQueryClient, queryOptions } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { contenuNote } from "@/lib/notes";

export const notesQuery = (dossierId: string) => queryOptions({
  queryKey: ["notes-dossier", dossierId],
  queryFn: async () => {
    const { data, error } = await supabase.from("notes_dossiers").select("id,dossier_id,auteur,contenu,created_at").eq("dossier_id", dossierId).order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  },
});

export function NotesDossier({ dossierId, auteur }: { dossierId: string; auteur: string }) {
  const { data: notes, isPending, error, refetch } = useQuery(notesQuery(dossierId));
  const qc = useQueryClient();
  const [contenu, setContenu] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function ajouter(e: FormEvent) {
    e.preventDefault();
    setErreur(null);
    try {
      const texte = contenuNote(contenu);
      setBusy(true);
      const { error } = await supabase.from("notes_dossiers").insert({ dossier_id: dossierId, auteur, contenu: texte });
      if (error) throw new Error(error.message);
      setContenu("");
      await qc.invalidateQueries({ queryKey: ["notes-dossier", dossierId] });
    } catch (e) { setErreur(e instanceof Error ? e.message : "La note n’a pas pu être enregistrée."); }
    finally { setBusy(false); }
  }
  return (
    <section className="min-w-0 space-y-3 border-t pt-4" aria-label="Journal des notes">
      <h3 className="font-semibold">Journal des notes</h3>
      <form onSubmit={ajouter} className="space-y-2">
        <Label htmlFor="nouvelle-note">Nouvelle note</Label>
        <Textarea id="nouvelle-note" value={contenu} onChange={(e) => setContenu(e.target.value)} disabled={busy} rows={3} />
        {erreur && <p role="alert" className="text-sm text-destructive">{erreur}</p>}
        <Button type="submit" size="sm" disabled={busy || !contenu.trim()}><Plus />{busy ? "Enregistrement…" : "Ajouter la note"}</Button>
      </form>
      {isPending && <p className="text-sm text-muted-foreground">Chargement des notes…</p>}
      {error && <div role="alert" className="text-sm text-destructive">Impossible de charger les notes. <Button variant="link" size="sm" onClick={() => void refetch()}>Réessayer</Button></div>}
      {notes?.length === 0 && <p className="text-sm text-muted-foreground">Aucune note pour ce dossier.</p>}
      <ol className="max-h-72 space-y-3 overflow-y-auto">
        {notes?.map((note) => <li key={note.id} className="border-l-2 border-primary pl-3">
          <p className="text-xs text-muted-foreground"><time dateTime={note.created_at}>{new Date(note.created_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</time>{note.auteur && ` · ${note.auteur}`}</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{note.contenu}</p>
        </li>)}
      </ol>
    </section>
  );
}