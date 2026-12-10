import { useState, type FormEvent } from "react";
import { Loader2, Save, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { libelleMois } from "@/lib/credit";

type Props = {
  mois: string;
  objectif: number;
  onClose: () => void;
  onSave: (mois: string, montant: number) => Promise<boolean>;
};

export function ParametresObjectif({ mois, objectif, onClose, onSave }: Props) {
  const [montant, setMontant] = useState(objectif ? String(objectif) : "");
  const [busy, setBusy] = useState(false);
  const [erreur, setErreur] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const n = Number(montant);
    if (!Number.isFinite(n) || n <= 0) {
      setErreur("L’objectif doit être supérieur à 0.");
      return;
    }
    setBusy(true);
    setErreur("");
    try {
      if (await onSave(mois, n)) onClose();
      else setErreur("L’objectif n’a pas été enregistré. Réessayez.");
    } catch {
      setErreur("Enregistrement impossible. Vérifiez votre connexion et réessayez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Paramètres</DialogTitle>
          <DialogDescription>{libelleMois(mois)}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="space-y-5">
          <div className="space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Target className="size-4 text-success" />Objectif de décaissement</h2>
            <div className="space-y-2">
              <Label htmlFor="objectif-mensuel">Montant de l’objectif (FCFA)</Label>
              <Input id="objectif-mensuel" type="number" inputMode="numeric" min={1} step="any" required value={montant} disabled={busy} onChange={(e) => { setMontant(e.target.value); setErreur(""); }} aria-invalid={!!erreur} aria-describedby={erreur ? "objectif-erreur" : undefined} />
              {erreur && <p id="objectif-erreur" role="alert" className="text-sm text-destructive">{erreur}</p>}
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Annuler</Button>
            <Button type="submit" disabled={busy}>{busy ? <Loader2 className="animate-spin motion-reduce:animate-none" /> : <Save />}{busy ? "Enregistrement…" : "Enregistrer"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}