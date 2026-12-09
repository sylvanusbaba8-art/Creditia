import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Download, Eraser, LayoutGrid, MoreHorizontal, LogOut, Plus, Printer, Table2, Target, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BrandLogo } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { donneesQuery, useRefresh } from "@/components/credit/data";
import { RechercheDossiers } from "@/components/credit/RechercheDossiers";
import { DossierDialog, MontantValideDialog, type DossierForm } from "@/components/credit/DossierDialog";
import { Kanban, Tableau, tone, type Actions } from "@/components/credit/Vues";
import {
  STATUTS_VALIDES, compteRendu, filtrer, formatFCFA, libelleMois, moisCourant, montantDecaisse, montantValideOk,
  normaliserImport, progressionPeriode, statsParStatut, filtrerParLocalite, localitesDisponibles, normaliserLocalite, type Dossier, type ImportResult,
} from "@/lib/credit";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/tableau-de-bord")({
  head: () => ({
    meta: [
      { title: "Tableau de bord — creditia" },
      { name: "description", content: "Statistiques, objectifs et dossiers de crédit du mois." },
      { property: "og:title", content: "Tableau de bord — creditia" },
      { property: "og:description", content: "Statistiques, objectifs et dossiers de crédit du mois." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(donneesQuery),
  component: TableauDeBord,
});

function TableauDeBord() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(donneesQuery);
  const refresh = useRefresh();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [mois, setMois] = useState(moisCourant());
  const [q, setQ] = useState("");
  const [localite, setLocalite] = useState("tous");
  const [vue, setVue] = useState<"kanban" | "tableau">("kanban");
  const [edition, setEdition] = useState<{ open: boolean; d: Dossier | null; mode: "consultation" | "edition" }>({ open: false, d: null, mode: "consultation" });
  const [attente, setAttente] = useState<{ d: Dossier; statut: string } | null>(null);
  const [suppr, setSuppr] = useState<Dossier | null>(null);
  const [effacer, setEffacer] = useState<0 | 1 | 2>(0);
  const [restore, setRestore] = useState<ImportResult | null>(null);
  const [progOpen, setProgOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [periode, setPeriode] = useState("3");
  const fileRef = useRef<HTMLInputElement>(null);
  const [profilNom, setProfilNom] = useState<string | null>(null);

  useEffect(() => {
    void supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle().then(({ data: p }) => setProfilNom(p?.display_name ?? null));
  }, [user.id]);

  const moisDispo = useMemo(() => {
    const s = new Set([moisCourant(), ...data.dossiers.map((d) => d.mois_suivi), ...data.traces.map((t) => t.mois_quitte)]);
    return [...s].sort().reverse();
  }, [data]);

  const dossiersMois = data.dossiers.filter((d) => d.mois_suivi === mois);
  const localites = localitesDisponibles(data.dossiers);
  const localiteChoisie = localite === "tous" ? "" : localite === "sans" ? null : localite.slice("localite:".length);
  const dossiersLocalite = filtrerParLocalite(data.dossiers, localiteChoisie);
  const filtres = filtrer(dossiersLocalite.filter((d) => d.mois_suivi === mois), q);
  const idsLocalite = new Set(dossiersLocalite.map((d) => d.id));
  const tracesMois = data.traces.filter((t) => t.mois_quitte === mois && (localite === "tous" || idsLocalite.has(t.dossier_id)));
  const cr = compteRendu(dossiersMois);
  const stats = statsParStatut(filtres, tracesMois);
  const objectif = data.objectifs.find((o) => o.mois === mois)?.montant_objectif ?? 0;
  const decaisse = montantDecaisse(data.dossiers, mois);
  const pct = objectif > 0 ? (decaisse / objectif) * 100 : 0;
  const prog = progressionPeriode(data.dossiers, data.objectifs, mois, Number(periode));

  const err = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

  async function enregistrer(f: DossierForm) {
    if (edition.d && edition.mode !== "edition") return;
    const payload = { ...f, montant_valide: STATUTS_VALIDES.includes(f.statut) ? f.montant_valide : f.montant_valide ?? null };
    if (edition.d) err((await supabase.from("dossiers").update(payload).eq("id", edition.d.id)).error);
    else err((await supabase.from("dossiers").insert({ ...payload, mois_suivi: moisCourant() })).error);
    toast.success(edition.d ? "Dossier modifié" : "Dossier ajouté au mois en cours");
    await refresh();
  }

  async function changerStatut(d: Dossier, statut: string, valide?: number) {
    const montant_valide = valide ?? d.montant_valide;
    if (!montantValideOk(statut, d.montant_demande, montant_valide)) { setAttente({ d, statut }); return; }
    const { error } = await supabase.from("dossiers").update({ statut, montant_valide }).eq("id", d.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`Déplacé vers « ${statut} »`);
    await refresh();
  }

  const actions: Actions = {
    onOpen: (d) => setEdition({ open: true, d, mode: "consultation" }),
    onEdit: (d) => setEdition({ open: true, d, mode: "edition" }),
    onDelete: setSuppr,
    onMove: changerStatut,
    onReport: async (d) => {
      const { error } = await supabase.rpc("reporter_dossier", { p_id: d.id });
      if (error) { toast.error(error.message); return; }
      toast.success(`${d.prenom} ${d.nom} reporté au mois suivant`);
      await refresh();
    },
  };

  async function enregistrerObjectif(v: string) {
    const n = Number(v);
    if (!(n > 0)) { toast.error("L’objectif doit être supérieur à 0."); return; }
    const { error } = await supabase.from("objectifs").upsert({ mois, montant_objectif: n, user_id: user.id }, { onConflict: "user_id,mois" });
    if (error) { toast.error(error.message); return; }
    toast.success("Objectif enregistré");
    await refresh();
  }

  async function sauvegarder() {
    const { data: notes, error } = await supabase.from("notes_dossiers").select("id,dossier_id,auteur,contenu,created_at").order("created_at");
    if (error) { toast.error("Sauvegarde impossible : " + error.message); return; }
    const blob = new Blob([JSON.stringify({ dossiers: data.dossiers, traces_reports: data.traces, objectifs: data.objectifs, notes_dossiers: notes }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `creditia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function lireFichier(file: File) {
    try { setRestore(normaliserImport(JSON.parse(await file.text()))); }
    catch (e) { toast.error(e instanceof SyntaxError ? "Fichier JSON illisible." : e instanceof Error ? e.message : "Import refusé"); }
    if (fileRef.current) fileRef.current.value = "";
  }

  async function deconnexion() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="bg-hero min-h-screen">
      <header className="no-print sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 sm:flex sm:flex-wrap sm:gap-3 sm:px-4 sm:py-3">
          <div className="order-1 min-w-0"><BrandLogo /></div>
          <div className="order-3 col-span-2 min-w-0 w-full sm:order-2 sm:w-auto">
            <Select value={mois} onValueChange={setMois}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Mois"><SelectValue /></SelectTrigger>
              <SelectContent>{moisDispo.map((m) => <SelectItem key={m} value={m}>{libelleMois(m)}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="order-2 ml-auto flex shrink-0 items-center gap-2 sm:order-3">
            <span className="hidden max-w-48 truncate text-sm text-muted-foreground md:inline">{profilNom || user.email}</span>
            <ThemeToggle />
            <Button variant="outline" size="sm" aria-label="Déconnexion" onClick={deconnexion}><LogOut /><span className="hidden sm:inline">Déconnexion</span></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 px-3 py-4 sm:space-y-6 sm:px-4 sm:py-6">
        <div className="print-only">
          <h1 className="text-2xl font-semibold">creditia — Rapport de {libelleMois(mois)}</h1>
          <p className="text-sm">Édité le {new Date().toLocaleDateString("fr-FR")}</p>
        </div>

        <section className="no-print grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:flex-wrap">
          <div className="col-span-2 min-w-0 sm:flex-1"><RechercheDossiers key={mois} value={q} onChange={setQ} dossiers={filtres} onOpen={actions.onOpen} /></div>
          <Button className="col-start-2 row-start-2 px-2 sm:px-4" onClick={() => setEdition({ open: true, d: null, mode: "edition" })}><Plus />Nouveau</Button>
          <div className="col-start-1 row-start-2 flex min-w-0 rounded-md border p-0.5">
            <Button className="min-w-0 flex-1 px-2 sm:flex-none sm:px-3" size="sm" variant={vue === "kanban" ? "secondary" : "ghost"} onClick={() => setVue("kanban")}><LayoutGrid />Kanban</Button>
            <Button className="min-w-0 flex-1 px-2 sm:flex-none sm:px-3" size="sm" variant={vue === "tableau" ? "secondary" : "ghost"} onClick={() => setVue("tableau")}><Table2 />Tableau</Button>
          </div>
          <div className="col-span-2 flex justify-end sm:hidden">
            <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="Autres actions" title="Autres actions"><MoreHorizontal /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => void sauvegarder()}><Download />Sauvegarder</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => fileRef.current?.click()}><Upload />Restaurer</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => window.print()}><Printer />Imprimer</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onSelect={() => setEffacer(1)}><Eraser />Effacer</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Button className="hidden sm:inline-flex" size="sm" variant="outline" onClick={sauvegarder}><Download />Sauvegarder</Button>
          <Button className="hidden sm:inline-flex" size="sm" variant="outline" onClick={() => fileRef.current?.click()}><Upload />Restaurer</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void lireFichier(f); }} />
          <Button className="hidden sm:inline-flex" size="sm" variant="outline" onClick={() => window.print()}><Printer />Imprimer</Button>
          <Button size="sm" variant="ghost" className="hidden text-destructive sm:inline-flex" onClick={() => setEffacer(1)}><Eraser />Effacer</Button>
        </section>

        <section className="no-print space-y-1.5">
          <label htmlFor="filtre-localite" className="text-sm font-medium">Quartier ou village</label>
          <Select value={localite} onValueChange={setLocalite}>
            <SelectTrigger id="filtre-localite" className="w-full sm:w-72" aria-label="Filtrer par quartier ou village"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="tous">Tous les quartiers et villages</SelectItem>
              <SelectItem value="sans">Non renseigné</SelectItem>
              {localites.map((l) => <SelectItem key={normaliserLocalite(l)} value={`localite:${normaliserLocalite(l)}`}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
        </section>

        <section className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
          <Kpi label="Dossiers suivis" value={String(cr.nombre)} />
          <Kpi label="Montants demandés" value={formatFCFA(cr.totalDemande)} />
          <Kpi label="Dossiers reportés" value={String(cr.reportes)} />
          <div className="col-span-2 min-w-0 rounded-2xl border bg-card p-3 shadow-card sm:p-4 lg:col-span-1">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase text-muted-foreground">Objectif de décaissement</p>
              <Target className="size-4 shrink-0 text-success" />
            </div>
            <p className="tabular mt-1 break-words font-display text-lg font-semibold">{formatFCFA(decaisse)} <span className="text-sm font-normal text-muted-foreground">/ {objectif ? formatFCFA(objectif) : "non défini"}</span></p>
            <Progress value={Math.min(100, pct)} className="mt-2" />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="tabular font-display text-sm font-semibold text-success">{pct.toFixed(1)} %</span>
              <Button size="sm" variant="link" className="no-print h-auto max-w-full whitespace-normal p-0 text-left" onClick={() => setProgOpen(true)}>Voir la progression</Button>
            </div>
            <form className="no-print mt-2 flex gap-2" key={mois + objectif} onSubmit={(e) => { e.preventDefault(); void enregistrerObjectif(String(new FormData(e.currentTarget).get("obj"))); }}>
              <Input name="obj" type="number" min={1} inputMode="numeric" defaultValue={objectif || ""} placeholder="Objectif FCFA" className="h-8 min-w-0" aria-label="Objectif du mois" />
              <Button size="sm" type="submit">OK</Button>
            </form>
          </div>
        </section>

        <section className="min-w-0 border-y border-border py-3 sm:py-4">
          <Button variant="ghost" className="mb-1 w-full justify-between px-0 sm:hidden" aria-expanded={statsOpen} aria-controls="statistiques-mobiles" onClick={() => setStatsOpen(!statsOpen)}>Statistiques par statut<ChevronDown className={cn("transition-transform", statsOpen && "rotate-180")} /></Button>
          <div id="statistiques-mobiles" className={cn(statsOpen ? "block" : "hidden", "sm:block")}>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="hidden text-lg font-semibold sm:block">Statistiques par statut</h2>
            <p className="tabular text-sm text-muted-foreground">Total demandé {formatFCFA(stats.totalDemande)} · Total validé {formatFCFA(stats.totalValide)}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
            {stats.lignes.map((l) => (
              <div key={l.statut} className="min-w-0 rounded-xl bg-muted/50 p-3">
                <div className="flex items-center gap-2"><span className={cn("size-2 rounded-full", tone(l.statut))} /><p className="text-xs text-muted-foreground">{l.statut}</p></div>
                <p className="mt-1 font-display text-2xl font-semibold">{l.nombre}</p>
                <p className="tabular text-xs">{formatFCFA(l.montant)}</p>
                <p className="text-xs text-muted-foreground">{l.part.toFixed(1)} %</p>
              </div>
            ))}
          </div>
          </div>
        </section>

        <section className="no-print min-w-0">{vue === "kanban" ? <Kanban dossiers={filtres} a={actions} /> : <Tableau dossiers={filtres} a={actions} />}</section>
        <section className="print-only"><Tableau dossiers={filtres} actions={false} /></section>
      </main>

      <DossierDialog open={edition.open} initial={edition.d} mode={edition.mode} onEdit={() => setEdition((s) => ({ ...s, mode: "edition" }))} auteur={profilNom || user.email || ""} onOpenChange={(o) => setEdition((s) => ({ ...s, open: o }))} onSave={enregistrer} />
      <MontantValideDialog dossier={attente?.d ?? null} statut={attente?.statut ?? ""} onCancel={() => setAttente(null)}
        onConfirm={async (v) => { if (attente) { const a = attente; setAttente(null); await changerStatut(a.d, a.statut, v); } }} />

      <Dialog open={progOpen} onOpenChange={setProgOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Progression des décaissements</DialogTitle><DialogDescription>Période se terminant en {libelleMois(mois)}.</DialogDescription></DialogHeader>
          <Select value={periode} onValueChange={setPeriode}>
            <SelectTrigger aria-label="Période"><SelectValue /></SelectTrigger>
            <SelectContent>{["1", "3", "6", "12"].map((p) => <SelectItem key={p} value={p}>{p} mois</SelectItem>)}</SelectContent>
          </Select>
          <div className="space-y-2">
            <p className="tabular">Décaissé : {formatFCFA(prog.decaisse)}</p>
            <p className="tabular">Objectifs cumulés : {formatFCFA(prog.objectif)}</p>
            <Progress value={Math.min(100, prog.pourcentage)} />
            <p className="tabular font-display text-lg font-semibold text-success">{prog.pourcentage.toFixed(1)} %</p>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!suppr} onOpenChange={(o) => !o && setSuppr(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Supprimer ce dossier ?</AlertDialogTitle><AlertDialogDescription>{suppr?.prenom} {suppr?.nom} — {suppr?.objet}. Cette action est définitive.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { if (!suppr) return; const { error } = await supabase.from("dossiers").delete().eq("id", suppr.id); if (error) toast.error(error.message); else { toast.success("Dossier supprimé"); await refresh(); } }}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!restore} onOpenChange={(o) => !o && setRestore(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remplacer toutes les données ?</AlertDialogTitle>
            <AlertDialogDescription>{restore?.dossiers.length} dossiers, {restore?.traces_reports.length} traces, {restore?.objectifs.length} objectifs et {restore?.notes_dossiers.length} notes remplaceront les données actuelles.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (!restore) return;
              const { error } = await supabase.rpc("restaurer_donnees_avec_notes", { p_dossiers: restore.dossiers, p_traces: restore.traces_reports, p_objectifs: restore.objectifs, p_notes: restore.notes_dossiers });
              if (error) toast.error(`Restauration refusée : ${error.message}`); else { toast.success("Données restaurées"); await qc.invalidateQueries({ queryKey: ["notes-dossier"] }); await refresh(); }
            }}>Restaurer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={effacer > 0} onOpenChange={(o) => !o && setEffacer(0)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{effacer === 1 ? "Effacer toutes les données ?" : "Confirmation finale"}</AlertDialogTitle>
            <AlertDialogDescription>{effacer === 1 ? "Tous les dossiers, notes, traces de report et objectifs seront supprimés." : "Cette suppression est irréversible. Pensez à sauvegarder avant. Confirmer ?"}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={async (e) => {
              if (effacer === 1) { e.preventDefault(); setEffacer(2); return; }
              const { error } = await supabase.rpc("effacer_donnees");
              if (error) toast.error(error.message); else { toast.success("Toutes les données ont été effacées"); await refresh(); }
            }}>{effacer === 1 ? "Continuer" : "Tout effacer"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl border bg-card p-3 shadow-card sm:p-4">
      <p className="text-xs uppercase text-muted-foreground">{label}</p>
      <p className="tabular mt-2 break-words font-display text-lg font-semibold sm:text-2xl">{value}</p>
    </div>
  );
}
