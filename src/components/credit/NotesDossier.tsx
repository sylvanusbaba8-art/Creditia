import { useQuery, useQueryClient, queryOptions } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { contenuNote } from "@/lib/notes";
import { EnregistreurAudio } from "@/components/credit/EnregistreurAudio";
import { sourceAudio, type AudioNote } from "@/lib/audio";
import type { Caution } from "@/lib/contacts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const notesQuery = (dossierId: string) => queryOptions({
  queryKey: ["notes-dossier", dossierId],
  queryFn: async () => {
    const { data, error } = await supabase.from("notes_dossiers").select("id,dossier_id,auteur,contenu,created_at,audio_base64,audio_type").eq("dossier_id", dossierId).order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  },
});

export function NotesDossier({ dossierId, auteur, cautions = [] }: { dossierId: string; auteur: string; cautions?: Caution[] }) {
  const { data: notes, isPending, error, refetch } = useQuery(notesQuery(dossierId));
  const qc = useQueryClient();
  const [contenu, setContenu] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [audio, setAudio] = useState<AudioNote | null>(null);
  const [recording, setRecording] = useState(false);
  const [sujet, setSujet] = useState("general");
  async function ajouter(e: FormEvent) {
    e.preventDefault();
    if (recording || busy) return;
    setErreur(null);
    try {
      const cible = sujet === "client" ? "Repérage — Maison du client" : cautions.find((c) => c.id === sujet);
      const prefixe = typeof cible === "string" ? cible : cible ? `Repérage — Maison de la caution : ${cible.prenom} ${cible.nom}` : "";
      const texte = [prefixe, audio ? contenu.trim() : contenuNote(contenu)].filter(Boolean).join("\n");
      setBusy(true);
      const { error } = await supabase.from("notes_dossiers").insert({ dossier_id: dossierId, auteur, contenu: texte, ...(audio ?? {}) });
      if (error) throw new Error(error.message);
      setContenu("");
      setAudio(null); setSujet("general");
      await qc.invalidateQueries({ queryKey: ["notes-dossier", dossierId] });
    } catch (e) { setErreur(e instanceof Error ? e.message : "La note n’a pas pu être enregistrée."); }
    finally { setBusy(false); }
  }
  return (
    <section className="min-w-0 space-y-3 border-t pt-4" aria-label="Journal des notes">
      <h3 className="font-semibold">Journal des notes</h3>
      <form onSubmit={ajouter} className="space-y-2">
        <Label htmlFor="nouvelle-note">Nouvelle note</Label>
        <Select value={sujet} onValueChange={setSujet} disabled={busy}><SelectTrigger aria-label="Objet de la note"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="general">Note générale</SelectItem><SelectItem value="client">Maison du client</SelectItem>{cautions.map((c) => <SelectItem key={c.id} value={c.id}>Maison — {c.prenom} {c.nom}</SelectItem>)}</SelectContent></Select>
        <Textarea id="nouvelle-note" value={contenu} onChange={(e) => setContenu(e.target.value)} disabled={busy} rows={3} />
        <EnregistreurAudio audio={audio} onChange={setAudio} onRecording={setRecording} disabled={busy} />
        {erreur && <p role="alert" className="text-sm text-destructive">{erreur}</p>}
        <Button type="submit" size="sm" disabled={busy || recording || (!contenu.trim() && !audio)}><Plus />{busy ? "Enregistrement…" : "Ajouter la note"}</Button>
      </form>
      {isPending && <p className="text-sm text-muted-foreground">Chargement des notes…</p>}
      {error && <div role="alert" className="text-sm text-destructive">Impossible de charger les notes. <Button variant="link" size="sm" onClick={() => void refetch()}>Réessayer</Button></div>}
      {notes?.length === 0 && <p className="text-sm text-muted-foreground">Aucune note pour ce dossier.</p>}
      <ol className="max-h-72 space-y-3 overflow-y-auto">
        {notes?.map((note) => <li key={note.id} className="border-l-2 border-primary pl-3">
          <p className="text-xs text-muted-foreground"><time dateTime={note.created_at}>{new Date(note.created_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}</time>{note.auteur && ` · ${note.auteur}`}</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{note.contenu}</p>
          {note.audio_base64 && note.audio_type && <audio className="mt-2 h-10 w-full min-w-0" controls preload="none" aria-label="Écouter la note vocale" src={sourceAudio({ audio_base64: note.audio_base64, audio_type: note.audio_type })} />}
        </li>)}
      </ol>
    </section>
  );
}