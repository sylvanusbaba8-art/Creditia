import { useEffect, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STATUTS, STATUTS_VALIDES, montantValideOk, extraireTelephones, joindreTelephones, formatFCFA, libelleMois, type Dossier } from "@/lib/credit";
import { NotesDossier } from "@/components/credit/NotesDossier";
import { LienTelephone } from "@/components/credit/Vues";
import { ContactFields, ContactDetails } from "@/components/credit/ContactFields";
import { normaliserContact, normaliserCautions, type Contact, type Caution } from "@/lib/contacts";

export type DossierForm = Pick<Dossier, "nom" | "prenom" | "telephone" | "quartier_village" | "objet" | "montant_demande" | "montant_valide" | "statut" | "urgence_nom" | "urgence_prenom" | "urgence_telephone" | "cautions">;

export function DossierDialog({ open, onOpenChange, initial, onSave, auteur = "", mode = "consultation", onEdit }: {
  open: boolean; onOpenChange: (o: boolean) => void; initial: Dossier | null; onSave: (f: DossierForm) => Promise<void>; auteur?: string;
  mode?: "consultation" | "edition"; onEdit?: () => void;
}) {
  const consultation = initial !== null && mode === "consultation";
  const [statut, setStatut] = useState<string>(STATUTS[0]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [telephones, setTelephones] = useState<string[]>([""]);
  const [urgence, setUrgence] = useState<Contact | null>(null);
  const [cautions, setCautions] = useState<Caution[]>([]);
  useEffect(() => { if (open) {
    setStatut(initial?.statut ?? STATUTS[0]); setErr(null);
    const numeros = extraireTelephones(initial?.telephone ?? "");
    setTelephones(numeros.length ? numeros : [""]);
    setUrgence(initial?.urgence_nom || initial?.urgence_prenom || initial?.urgence_telephone ? { nom: initial.urgence_nom ?? "", prenom: initial.urgence_prenom ?? "", telephone: initial.urgence_telephone ?? "" } : null);
    setCautions(initial?.cautions ?? []);
  } }, [open, initial]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (consultation) return;
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) ?? "").trim();
    const demande = Number(s("montant_demande"));
    const valideRaw = s("montant_valide");
    const valide = valideRaw === "" ? null : Number(valideRaw);
    const numeros = telephones.flatMap(extraireTelephones);
    const form: DossierForm = { nom: s("nom"), prenom: s("prenom"), telephone: joindreTelephones(numeros), quartier_village: s("quartier_village") || null, objet: s("objet"), montant_demande: demande, montant_valide: valide, statut };
    try {
      const contact = urgence ? normaliserContact(urgence) : null;
      form.urgence_nom = contact?.nom ?? null; form.urgence_prenom = contact?.prenom ?? null; form.urgence_telephone = contact?.telephone ?? null;
      form.cautions = normaliserCautions(cautions);
    } catch (e) { return setErr(e instanceof Error ? e.message : "Coordonnées invalides."); }
    if (!form.nom || !form.prenom || !form.telephone || !form.objet) return setErr("Nom, prénom, téléphone et objet sont obligatoires.");
    if (form.nom.length > 100 || form.prenom.length > 100 || form.objet.length > 200 || numeros.some((n) => n.length > 30)) return setErr("Un des champs est trop long.");
    if (!(demande > 0)) return setErr("Le montant demandé doit être supérieur à 0.");
    if (!montantValideOk(statut, demande, valide)) return setErr("Pour ce statut, le montant validé doit être > 0 et ≤ au montant demandé.");
    setBusy(true);
    try { await onSave(form); onOpenChange(false); } catch (x) { setErr(x instanceof Error ? x.message : "Erreur d’enregistrement"); } finally { setBusy(false); }
  }
  const besoinValide = STATUTS_VALIDES.includes(statut);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle>{consultation ? "Fiche du dossier" : initial ? "Modifier le dossier" : "Nouveau dossier"}</DialogTitle>
          <DialogDescription>{initial ? `${initial.prenom} ${initial.nom} · ${libelleMois(initial.mois_suivi)}` : "Le dossier sera ajouté au mois en cours."}</DialogDescription>
        </DialogHeader>
        {consultation && initial ? (
          <>
            {onEdit && <div className="flex justify-end"><Button variant="outline" size="icon" aria-label="Modifier le dossier" title="Modifier le dossier" onClick={onEdit}><Pencil /></Button></div>}
            <dl className="grid min-w-0 grid-cols-2 gap-3 text-sm">
              <Information label="Nom">{initial.nom}</Information>
              <Information label="Prénom">{initial.prenom}</Information>
              <div className="col-span-2 min-w-0"><dt className="text-muted-foreground">Quartier ou village</dt><dd className="break-words font-medium">{initial.quartier_village || "Non renseigné"}</dd></div>
              <div className="col-span-2 min-w-0"><dt className="text-muted-foreground">Téléphone</dt><dd><LienTelephone d={initial} /></dd></div>
              <div className="col-span-2 min-w-0"><dt className="text-muted-foreground">Objet du crédit</dt><dd className="break-words font-medium">{initial.objet}</dd></div>
              <Information label="Montant demandé">{formatFCFA(initial.montant_demande)}</Information>
              <Information label="Montant validé">{initial.montant_valide !== null ? formatFCFA(initial.montant_valide) : "—"}</Information>
              <Information label="Statut">{initial.statut}</Information>
              <Information label="Mois de suivi">{libelleMois(initial.mois_suivi)}</Information>
            </dl>
            <section className="min-w-0 space-y-2 border-t pt-3" aria-label="Contact d’urgence"><h3 className="font-semibold">Contact d’urgence</h3>{initial.urgence_nom ? <ContactDetails value={{ nom: initial.urgence_nom, prenom: initial.urgence_prenom ?? "", telephone: initial.urgence_telephone ?? "" }} /> : <p className="text-sm text-muted-foreground">Non renseigné</p>}</section>
            <section className="min-w-0 space-y-3 border-t pt-3" aria-label="Cautions et témoins"><h3 className="font-semibold">Cautions / Témoins ({initial.cautions?.length ?? 0})</h3>{initial.cautions?.length ? initial.cautions.map((c) => <ContactDetails key={c.id} value={c} />) : <p className="text-sm text-muted-foreground">Aucune caution renseignée</p>}</section>
          </>
        ) : <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2" key={`form-${initial?.id ?? "new"}`}>
          <Champ id="nom" label="Nom" def={initial?.nom} />
          <Champ id="prenom" label="Prénom" def={initial?.prenom} />
          <div className="sm:col-span-2"><Champ id="quartier_village" label="Quartier ou village" def={initial?.quartier_village ?? ""} /></div>
          <div className="space-y-2 sm:col-span-2">
            {telephones.map((numero, i) => (
              <div key={i} className="space-y-1.5">
                <Label htmlFor={`telephone-${i}`}>Téléphone {i + 1}</Label>
                <div className="flex items-center gap-2">
                  <Input id={`telephone-${i}`} type="tel" value={numero} onChange={(e) => setTelephones((actuels) => actuels.map((n, index) => index === i ? e.target.value : n))} />
                  {telephones.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label={`Supprimer le téléphone ${i + 1}`} title={`Supprimer le téléphone ${i + 1}`} onClick={() => setTelephones((actuels) => actuels.filter((_, index) => index !== i))}><Trash2 /></Button>}
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setTelephones((actuels) => [...actuels, ""])}><Plus />Ajouter un numéro</Button>
          </div>
          <Champ id="objet" label="Objet du crédit" def={initial?.objet} />
          <Champ id="montant_demande" label="Montant demandé (FCFA)" type="number" def={initial?.montant_demande?.toString()} />
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Statut</Label>
            <Select value={statut} onValueChange={setStatut}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STATUTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {besoinValide && <Champ id="montant_valide" label="Montant validé (FCFA)" type="number" def={initial?.montant_valide?.toString()} />}
          <section className="min-w-0 space-y-3 border-t pt-3 sm:col-span-2" aria-label="Contact d’urgence">
            <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">Contact d’urgence</h3>{urgence && <Button type="button" variant="ghost" size="icon" title="Retirer le contact d’urgence" aria-label="Retirer le contact d’urgence" onClick={() => setUrgence(null)}><Trash2 /></Button>}</div>
            {urgence ? <ContactFields id="urgence" value={urgence} onChange={setUrgence} /> : <Button type="button" variant="outline" size="sm" onClick={() => setUrgence({ nom: "", prenom: "", telephone: "" })}><Plus />Ajouter un contact d’urgence</Button>}
          </section>
          <section className="min-w-0 space-y-3 border-t pt-3 sm:col-span-2" aria-label="Cautions et témoins">
            <h3 className="font-semibold">Cautions / Témoins</h3>
            {cautions.map((c, i) => <fieldset key={c.id} className="min-w-0 space-y-2 border-b pb-3"><legend className="flex w-full items-center justify-between gap-2 text-sm font-medium">Caution {i + 1}<Button type="button" variant="ghost" size="icon" title={`Retirer la caution ${i + 1}`} aria-label={`Retirer la caution ${i + 1}`} onClick={() => setCautions((cs) => cs.filter((v) => v.id !== c.id))}><Trash2 /></Button></legend><ContactFields id={`caution-${c.id}`} value={c} onChange={(v) => setCautions((cs) => cs.map((old) => old.id === c.id ? { ...old, ...v } : old))} /></fieldset>)}
            <Button type="button" variant="outline" size="sm" onClick={() => setCautions((cs) => [...cs, { id: crypto.randomUUID(), nom: "", prenom: "", telephone: "" }])}><Plus />Ajouter une caution</Button>
          </section>
          {err && <p role="alert" className="text-sm text-destructive sm:col-span-2">{err}</p>}
          <DialogFooter className="gap-2 sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button type="submit" disabled={busy}>{busy ? "Enregistrement…" : "Enregistrer"}</Button>
          </DialogFooter>
        </form>}
        {initial && <NotesDossier key={initial.id} dossierId={initial.id} auteur={auteur} cautions={initial.cautions ?? []} />}
        {consultation && <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Fermer</Button></DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}

function Information({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="min-w-0"><dt className="text-muted-foreground">{label}</dt><dd className="break-words font-medium">{children}</dd></div>;
}

function Champ({ id, label, type = "text", def }: { id: string; label: string; type?: string; def?: string | undefined }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} type={type} defaultValue={def ?? ""} min={type === "number" ? 1 : undefined} step={type === "number" ? 1 : undefined} inputMode={type === "number" ? "numeric" : undefined} />
    </div>
  );
}

export function MontantValideDialog({ dossier, statut, onCancel, onConfirm }: {
  dossier: Dossier | null; statut: string; onCancel: () => void; onConfirm: (v: number) => Promise<void>;
}) {
  const [v, setV] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setV(dossier?.montant_valide?.toString() ?? ""); setErr(null); }, [dossier]);
  return (
    <Dialog open={!!dossier} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Montant validé requis</DialogTitle>
          <DialogDescription>Pour passer {dossier?.prenom} {dossier?.nom} en « {statut} », saisissez le montant validé (≤ {dossier?.montant_demande.toLocaleString("fr-FR")} FCFA).</DialogDescription>
        </DialogHeader>
        <Input type="number" inputMode="numeric" autoFocus value={v} onChange={(e) => setV(e.target.value)} aria-label="Montant validé" />
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onCancel}>Annuler</Button>
          <Button onClick={async () => {
            const n = Number(v);
            if (!dossier || !(n > 0) || n > dossier.montant_demande) { setErr("Le montant doit être > 0 et ≤ au montant demandé."); return; }
            await onConfirm(n);
          }}>Valider</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
