import { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LienTelephone, tone } from "@/components/credit/Vues";
import { formatFCFA, libelleMois, type Dossier } from "@/lib/credit";
import { cn } from "@/lib/utils";

export function RechercheDossiers({ value, onChange, dossiers, onOpen }: {
  value: string;
  onChange: (value: string) => void;
  dossiers: Dossier[];
  onOpen: (dossier: Dossier) => void;
}) {
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const saisie = useRef<HTMLInputElement>(null);
  const id = useId();
  const visible = ouvert && value.trim().length > 0;
  const apercus = dossiers.slice(0, 20);

  useEffect(() => {
    function fermer(e: PointerEvent) {
      if (e.target instanceof Node && !racine.current?.contains(e.target)) setOuvert(false);
    }
    document.addEventListener("pointerdown", fermer);
    return () => document.removeEventListener("pointerdown", fermer);
  }, []);

  return (
    <div ref={racine} className="relative min-w-0 w-full flex-1" onBlur={(e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOuvert(false);
    }} onKeyDown={(e) => {
      if (e.key === "Escape") { saisie.current?.focus(); setOuvert(false); e.stopPropagation(); }
    }}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input ref={saisie} className="pl-9 pr-10" placeholder="Rechercher un dossier, tous mois confondus…" aria-label="Rechercher un dossier dans tous les mois" aria-expanded={visible} aria-controls={visible ? id : undefined}
        value={value} onFocus={() => setOuvert(true)} onChange={(e) => { onChange(e.target.value); setOuvert(true); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && value.trim()) {
            e.preventDefault();
            if (!visible) setOuvert(true);
            else racine.current?.querySelector<HTMLButtonElement>("[data-resultat]")?.focus();
          }
        }} />
      {value && <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0" aria-label="Effacer la recherche" title="Effacer la recherche" onClick={() => { onChange(""); setOuvert(false); saisie.current?.focus(); }}><X /></Button>}
      {visible && (
        <div id={id} role="region" aria-label="Résultats de la recherche" className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-card">
          <p role="status" className="border-b px-3 py-2 text-xs text-muted-foreground">
            {dossiers.length} dossier{dossiers.length !== 1 ? "s" : ""} trouvé{dossiers.length !== 1 ? "s" : ""} · Tous les mois
            {dossiers.length > apercus.length && ` · ${apercus.length} premiers affichés`}
          </p>
          <ul className="max-h-[min(22rem,45dvh)] overflow-y-auto overscroll-contain">
            {apercus.map((d) => (
              <li key={d.id} className="border-b last:border-b-0">
                <Button type="button" data-resultat variant="ghost" className="h-auto w-full flex-col items-start gap-1 rounded-none px-3 py-3 text-left whitespace-normal" aria-label={`Ouvrir le dossier de ${d.prenom} ${d.nom}`}
                  onClick={() => { setOuvert(false); onOpen(d); }} onKeyDown={(e) => {
                    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                    e.preventDefault();
                    const boutons = Array.from(racine.current?.querySelectorAll<HTMLButtonElement>("[data-resultat]") ?? []);
                    const index = boutons.indexOf(e.currentTarget);
                    if (e.key === "ArrowUp" && index === 0) saisie.current?.focus();
                    else boutons[index + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
                  }}>
                  <span className="w-full break-words font-semibold">{d.prenom} {d.nom}</span>
                  <span className="w-full break-words text-xs text-muted-foreground">{d.objet} · {libelleMois(d.mois_suivi)}</span>
                  {d.quartier_village && <span className="w-full break-words text-xs text-muted-foreground">{d.quartier_village}</span>}
                  <span className="flex items-center gap-2 text-xs"><span className={cn("size-2 shrink-0 rounded-full", tone(d.statut))} />{d.statut}</span>
                  <span className="tabular text-xs">Demandé : {formatFCFA(d.montant_demande)}</span>
                  {d.montant_valide != null && <span className="tabular text-xs text-success">Validé : {formatFCFA(d.montant_valide)}</span>}
                </Button>
                <div className="px-3 pb-3"><LienTelephone d={d} compact /></div>
              </li>
            ))}
            {!dossiers.length && <li className="px-3 py-5 text-sm text-muted-foreground">Aucun dossier trouvé dans les mois enregistrés.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}