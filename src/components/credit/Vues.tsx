import { useState, type DragEvent } from "react";
import { ArrowRightCircle, Phone, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { STATUTS, STATUTS_VALIDES, formatFCFA, libelleMois, montantPertinent, peutReporter, extraireTelephones, lienAppel, type Dossier } from "@/lib/credit";
import { cn } from "@/lib/utils";

export type Actions = {
  onOpen: (d: Dossier) => void;
  onEdit: (d: Dossier) => void;
  onDelete: (d: Dossier) => void;
  onReport: (d: Dossier) => void;
  onMove: (d: Dossier, statut: string) => void;
};

export const STATUT_TONE = ["bg-status-1", "bg-status-2", "bg-status-3", "bg-status-4", "bg-status-5"];
export const tone = (s: string) => STATUT_TONE[STATUTS.indexOf(s as (typeof STATUTS)[number])] ?? "bg-muted";

const INTERACTIF = "a, button, select, input, textarea, label, [role='combobox'], [role='listbox']";
function estInteraction(cible: EventTarget | null) {
  return cible instanceof Element && !!cible.closest(INTERACTIF);
}

function BoutonOuvrir({ d, a }: { d: Dossier; a?: Actions | undefined }) {
  const nom = `${d.prenom} ${d.nom}`;
  if (!a) return <p className="break-words font-semibold">{nom}</p>;
  return (
    <Button type="button" variant="ghost" aria-label={`Ouvrir la fiche de ${nom}`} onClick={() => a.onOpen(d)}
      className="block h-auto w-full whitespace-normal rounded-none p-0 text-left font-medium underline-offset-4 transition-colors hover:bg-transparent hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {nom}
    </Button>
  );
}

export function LienTelephone({ d, compact = false }: { d: Dossier; compact?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      {extraireTelephones(d.telephone).map((numero, i) => (
    <a
      key={`${numero}-${i}`}
      href={lienAppel(numero)}
      aria-label={`Appeler ${d.prenom} ${d.nom} au ${numero}`}
      className={cn(
        "inline-flex min-h-11 max-w-full items-center sm:min-h-0 gap-1.5 underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        compact && "text-xs text-muted-foreground",
      )}
    >
      <Phone className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-all whitespace-normal">{numero}</span>
    </a>
      ))}
    </div>
  );
}

function BoutonsActions({ d, a }: { d: Dossier; a: Actions }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button size="icon" variant="ghost" aria-label={`Modifier ${d.prenom} ${d.nom}`} onClick={() => a.onEdit(d)}><Pencil /></Button>
      <Button size="icon" variant="ghost" aria-label={`Supprimer ${d.prenom} ${d.nom}`} onClick={() => a.onDelete(d)}><Trash2 /></Button>
      {peutReporter(d) && (
        <Button size="sm" variant="outline" onClick={() => a.onReport(d)}><ArrowRightCircle />Reporter</Button>
      )}
    </div>
  );
}

function Carte({ d, a }: { d: Dossier; a: Actions }) {
  return (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", d.id)}
      onClick={(e) => { if (estInteraction(e.target)) return; a.onOpen(d); }}
      className="cursor-pointer space-y-2 rounded-xl border bg-card p-3 shadow-card transition-colors hover:border-primary/60 active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <BoutonOuvrir d={d} a={a} />
          <LienTelephone d={d} compact />
        </div>
        {d.est_reporte && <Badge variant="secondary">Reporté</Badge>}
      </div>
      <p className="break-words text-sm text-muted-foreground">{d.objet}</p>
      {d.quartier_village && <p className="break-words text-xs text-muted-foreground">{d.quartier_village}</p>}
      <p className={cn("tabular font-display text-sm font-semibold", STATUTS_VALIDES.includes(d.statut) && "text-success")}>{formatFCFA(montantPertinent(d))}</p>
      <Select value={d.statut} onValueChange={(s) => a.onMove(d, s)}>
        <SelectTrigger className="h-8 text-xs" aria-label="Déplacer vers"><SelectValue /></SelectTrigger>
        <SelectContent>{STATUTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
      </Select>
      <BoutonsActions d={d} a={a} />
    </article>
  );
}

export function Kanban({ dossiers, a }: { dossiers: Dossier[]; a: Actions }) {
  const [onglet, setOnglet] = useState<string>(STATUTS[0]);
  const [survol, setSurvol] = useState<string | null>(null);
  const drop = (s: string) => (e: DragEvent) => {
    e.preventDefault(); setSurvol(null);
    const d = dossiers.find((x) => x.id === e.dataTransfer.getData("text/plain"));
    if (d && d.statut !== s) a.onMove(d, s);
  };
  return (
    <div>
      <div className="mb-3 flex max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-1 lg:hidden" role="tablist">
        {STATUTS.map((s) => (
          <Button variant="outline" key={s} role="tab" aria-selected={onglet === s} onClick={() => setOnglet(s)}
            className={cn("min-h-11 shrink-0 rounded-md border px-3 py-1.5 text-xs", onglet === s ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground")}>
            {s} ({dossiers.filter((d) => d.statut === s).length})
          </Button>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-5">
        {STATUTS.map((s) => {
          const liste = dossiers.filter((d) => d.statut === s);
          return (
            <section key={s} onDragOver={(e) => { e.preventDefault(); setSurvol(s); }} onDragLeave={() => setSurvol(null)} onDrop={drop(s)}
              className={cn("min-h-40 rounded-2xl border bg-muted/40 p-2", onglet === s ? "block" : "hidden lg:block", survol === s && "border-primary")}>
              <header className="mb-2 flex items-center gap-2 px-1">
                <span className={cn("size-2.5 rounded-full", tone(s))} />
                <h3 className="text-sm font-semibold">{s}</h3>
                <span className="ml-auto text-xs text-muted-foreground">{liste.length}</span>
              </header>
              <div className="space-y-2">
                {liste.map((d) => <Carte key={d.id} d={d} a={a} />)}
                {!liste.length && <p className="px-1 py-6 text-center text-xs text-muted-foreground">Aucun dossier</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function Tableau({ dossiers, a, actions = true }: { dossiers: Dossier[]; a?: Actions; actions?: boolean }) {
  return (
    <>
      {actions && <div className="space-y-3 md:hidden">
        {dossiers.map((d) => (
          <article key={d.id} onClick={(e) => { if (!a || estInteraction(e.target)) return; a.onOpen(d); }}
            className="min-w-0 cursor-pointer space-y-3 rounded-xl border bg-card p-3 shadow-card transition-colors hover:border-primary/60">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <BoutonOuvrir d={d} a={a} />
              {d.est_reporte && <Badge variant="secondary">Reporté</Badge>}
            </div>
            <LienTelephone d={d} />
            <p className="break-words text-sm text-muted-foreground">{d.objet}</p>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="col-span-2 min-w-0"><dt className="text-xs text-muted-foreground">Quartier ou village</dt><dd className="break-words">{d.quartier_village || "Non renseigné"}</dd></div>
              <div className="min-w-0"><dt className="text-xs text-muted-foreground">Demandé</dt><dd className="tabular break-words font-semibold">{formatFCFA(d.montant_demande)}</dd></div>
              <div className="min-w-0"><dt className="text-xs text-muted-foreground">Validé</dt><dd className="tabular break-words font-semibold text-success">{d.montant_valide != null ? formatFCFA(d.montant_valide) : "—"}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-muted-foreground">Mois</dt><dd>{libelleMois(d.mois_suivi)}</dd></div>
            </dl>
            <p className="flex items-center gap-2 text-sm"><span className={cn("size-2 shrink-0 rounded-full", tone(d.statut))} />{d.statut}</p>
            {a && <BoutonsActions d={d} a={a} />}
          </article>
        ))}
        {!dossiers.length && <p className="py-8 text-center text-sm text-muted-foreground">Aucun dossier pour ce mois.</p>}
      </div>}
      <div className={cn("overflow-x-auto rounded-2xl border bg-card", actions && "hidden md:block")}>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Client</TableHead><TableHead>Téléphone</TableHead><TableHead>Quartier ou village</TableHead><TableHead>Objet</TableHead><TableHead>Mois</TableHead>
            <TableHead className="text-right">Demandé</TableHead><TableHead className="text-right">Validé</TableHead><TableHead>Statut</TableHead>
            {actions && <TableHead className="no-print">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {dossiers.map((d) => (
            <TableRow key={d.id}>
              <TableCell className="font-medium">{d.prenom} {d.nom} {d.est_reporte && <Badge variant="secondary" className="ml-1">Reporté</Badge>}</TableCell>
              <TableCell><LienTelephone d={d} /></TableCell>
              <TableCell>{d.quartier_village || "Non renseigné"}</TableCell>
              <TableCell>{d.objet}</TableCell>
              <TableCell>{libelleMois(d.mois_suivi)}</TableCell>
              <TableCell className="tabular text-right">{formatFCFA(d.montant_demande)}</TableCell>
              <TableCell className="tabular text-right font-medium text-success">{d.montant_valide != null ? formatFCFA(d.montant_valide) : "—"}</TableCell>
              <TableCell><span className="inline-flex items-center gap-2"><span className={cn("size-2 rounded-full", tone(d.statut))} />{d.statut}</span></TableCell>
              {actions && a && <TableCell className="no-print"><BoutonsActions d={d} a={a} /></TableCell>}
            </TableRow>
          ))}
          {!dossiers.length && <TableRow><TableCell colSpan={actions ? 9 : 8} className="py-8 text-center text-muted-foreground">Aucun dossier pour ce mois.</TableCell></TableRow>}
        </TableBody>
      </Table>
    </div>
    </>
  );
}
