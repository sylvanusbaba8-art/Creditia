import { normaliserNotes, type NoteDossier } from "@/lib/notes";
import { normaliserCautions, normaliserContact, type Caution } from "@/lib/contacts";

export const STATUTS = [
  "En attente de montage",
  "Dossiers montés",
  "En attente au comité",
  "Validés, en attente de décaissement",
  "Dossiers décaissés",
] as const;
export type Statut = (typeof STATUTS)[number];
export const STATUTS_VALIDES: readonly string[] = [STATUTS[3], STATUTS[4]];
export const STATUTS_REPORTABLES: readonly string[] = [STATUTS[0], STATUTS[1], STATUTS[2]];

export type Dossier = {
  id: string;
  created_at: string;
  nom: string;
  prenom: string;
  telephone: string;
  quartier_village?: string | null;
  urgence_nom?: string | null;
  urgence_prenom?: string | null;
  urgence_telephone?: string | null;
  cautions?: Caution[];
  objet: string;
  montant_demande: number;
  montant_valide: number | null;
  statut: string;
  mois_suivi: string;
  est_reporte: boolean;
};
export type Trace = {
  id: string;
  dossier_id: string;
  mois_quitte: string;
  statut_au_depart: string;
  montant_demande: number;
  created_at: string;
};
export type Objectif = { mois: string; montant_objectif: number };

export function extraireTelephones(valeur: string): string[] {
  return valeur.split(/[;,/\n]+/).map((numero) => numero.trim()).filter(Boolean);
}

export function lienAppel(numero: string): string {
  const valeur = numero.trim();
  const chiffres = valeur.replace(/\D/g, "");
  return `tel:${valeur.startsWith("+") ? "+" : ""}${chiffres}`;
}

export function joindreTelephones(numeros: string[]): string {
  return numeros.flatMap(extraireTelephones).join(" ; ");
}

const fcfa = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
export const formatFCFA = (n: number) => `${fcfa.format(Math.round(n || 0))} FCFA`;

export const moisCourant = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export function ajouterMois(mois: string, n: number) {
  const [y, m] = mois.split("-").map(Number) as [number, number];
  const d = new Date(y, m - 1 + n, 1);
  return moisCourant(d);
}

const NOMS_MOIS = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
export function libelleMois(mois: string) {
  const [y, m] = mois.split("-").map(Number) as [number, number];
  return `${NOMS_MOIS[m - 1] ?? ""} ${y}`;
}

export function peutReporter(d: Pick<Dossier, "statut" | "mois_suivi">, today = new Date()) {
  if (!STATUTS_REPORTABLES.includes(d.statut)) return false;
  return moisCourant(today) >= ajouterMois(d.mois_suivi, 1);
}

export function montantPertinent(d: Pick<Dossier, "statut" | "montant_demande" | "montant_valide">) {
  return STATUTS_VALIDES.includes(d.statut) ? Number(d.montant_valide ?? 0) : Number(d.montant_demande);
}

export function montantValideOk(statut: string, demande: number, valide: number | null | undefined) {
  if (!STATUTS_VALIDES.includes(statut)) return true;
  return valide != null && valide > 0 && valide <= demande;
}

export function filtrer(dossiers: Dossier[], q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return dossiers;
  return dossiers.filter((d) =>
    [d.nom, d.prenom, d.objet, d.telephone, d.quartier_village ?? ""].some((v) => v.toLowerCase().includes(s)),
  );
}

export function normaliserLocalite(localite: string) {
  return localite.trim().replace(/\s+/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function localitesDisponibles(dossiers: Dossier[]) {
  const localites = new Map<string, string>();
  for (const d of dossiers) {
    const label = d.quartier_village?.trim().replace(/\s+/g, " ") ?? "";
    if (label && !localites.has(normaliserLocalite(label))) localites.set(normaliserLocalite(label), label);
  }
  return [...localites.values()].sort((a, b) => a.localeCompare(b, "fr"));
}

export function filtrerParLocalite(dossiers: Dossier[], localite: string | null) {
  if (localite === "") return dossiers;
  return dossiers.filter((d) => localite === null
    ? !d.quartier_village?.trim()
    : normaliserLocalite(d.quartier_village ?? "") === normaliserLocalite(localite));
}

export function compteRendu(dossiersMois: Dossier[]) {
  return {
    nombre: dossiersMois.length,
    totalDemande: dossiersMois.reduce((a, d) => a + Number(d.montant_demande), 0),
    reportes: dossiersMois.filter((d) => d.est_reporte).length,
  };
}

export function statsParStatut(dossiersFiltres: Dossier[], tracesMois: Trace[]) {
  const lignes = STATUTS.map((statut, i) => {
    const ds = dossiersFiltres.filter((d) => d.statut === statut);
    const ts = tracesMois.filter((t) => t.statut_au_depart === statut);
    const montant =
      i < 3
        ? ds.reduce((a, d) => a + Number(d.montant_demande), 0) +
          ts.reduce((a, t) => a + Number(t.montant_demande), 0)
        : ds.reduce((a, d) => a + Number(d.montant_valide ?? 0), 0);
    return { statut, nombre: ds.length + ts.length, montant, part: 0 };
  });
  const total = lignes.reduce((a, l) => a + l.nombre, 0);
  lignes.forEach((l) => (l.part = total ? (l.nombre / total) * 100 : 0));
  const totalDemande =
    dossiersFiltres.reduce((a, d) => a + Number(d.montant_demande), 0) +
    tracesMois.reduce((a, t) => a + Number(t.montant_demande), 0);
  const totalValide = dossiersFiltres
    .filter((d) => STATUTS_VALIDES.includes(d.statut))
    .reduce((a, d) => a + Number(d.montant_valide ?? 0), 0);
  return { lignes, total, totalDemande, totalValide };
}

export function montantDecaisse(dossiers: Dossier[], mois: string) {
  return dossiers
    .filter((d) => d.mois_suivi === mois && d.statut === STATUTS[4])
    .reduce((a, d) => a + Number(d.montant_valide ?? 0), 0);
}

export function progressionPeriode(dossiers: Dossier[], objectifs: Objectif[], finMois: string, nbMois: number) {
  const mois = Array.from({ length: nbMois }, (_, i) => ajouterMois(finMois, -i));
  const objectif = objectifs.filter((o) => mois.includes(o.mois)).reduce((a, o) => a + Number(o.montant_objectif), 0);
  const decaisse = mois.reduce((a, m) => a + montantDecaisse(dossiers, m), 0);
  return { objectif, decaisse, pourcentage: objectif > 0 ? (decaisse / objectif) * 100 : 0 };
}

const CODES: Record<string, Statut> = {
  en_attente_montage: STATUTS[0],
  dossiers_montes: STATUTS[1],
  monte: STATUTS[1],
  en_attente_comite: STATUTS[2],
  valide: STATUTS[3],
  valides_en_attente_decaisssement: STATUTS[3],
  valides_en_attente_decaissement: STATUTS[3],
  decaisse: STATUTS[4],
  dossiers_decaisses: STATUTS[4],
};

function normStatut(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if ((STATUTS as readonly string[]).includes(s)) return s;
  return CODES[s] ?? null;
}

const txt = (v: unknown) => (v == null ? "" : String(v).trim());
const num = (v: unknown) => (v == null || v === "" ? null : Number(v));

export type ImportResult = { dossiers: Dossier[]; traces_reports: Trace[]; objectifs: Objectif[]; notes_dossiers: NoteDossier[] };

export function normaliserImport(raw: unknown): ImportResult {
  const obj = raw as Record<string, unknown>;
  const liste = Array.isArray(raw) ? raw : Array.isArray(obj?.["dossiers"]) ? (obj["dossiers"] as unknown[]) : null;
  if (!liste) throw new Error("Format invalide : un tableau de dossiers ou un objet { dossiers, traces_reports, objectifs } est attendu.");
  const vus = new Set<string>();
  const dossiers = liste.map((r, i) => {
    const d = (r ?? {}) as Record<string, unknown>;
    const ligne = `Dossier n°${i + 1}`;
    const mois = txt(d["mois_suivi"] ?? d["mois"]);
    const orig = txt(d["originalMois"]);
    const statut = normStatut(d["statut"] ?? STATUTS[0]);
    const out: Dossier = {
      id: txt(d["id"]) || crypto.randomUUID(),
      created_at: txt(d["created_at"]) || new Date().toISOString(),
      nom: txt(d["nom"]),
      prenom: txt(d["prenom"]),
      telephone: txt(d["telephone"] ?? d["numero"]),
      quartier_village: txt(d["quartier_village"]) || null,
      urgence_nom: txt(d["urgence_nom"]) || null,
      urgence_prenom: txt(d["urgence_prenom"]) || null,
      urgence_telephone: txt(d["urgence_telephone"]) || null,
      cautions: normaliserCautions(d["cautions"]),
      objet: txt(d["objet"]),
      montant_demande: Number(num(d["montant_demande"] ?? d["montantDemande"]) ?? NaN),
      montant_valide: num(d["montant_valide"] ?? d["montantValide"]),
      statut: statut ?? "",
      mois_suivi: mois,
      est_reporte: Boolean(d["est_reporte"]) || (!!orig && !!mois && orig !== mois),
    };
    if (!out.nom || !out.prenom || !out.telephone || !out.objet) throw new Error(`${ligne} : nom, prénom, téléphone et objet sont obligatoires.`);
    if (out.urgence_nom || out.urgence_prenom || out.urgence_telephone) {
      const contact = normaliserContact({ nom: out.urgence_nom ?? "", prenom: out.urgence_prenom ?? "", telephone: out.urgence_telephone ?? "" });
      out.urgence_nom = contact.nom; out.urgence_prenom = contact.prenom; out.urgence_telephone = contact.telephone;
    }
    if (!(out.montant_demande > 0)) throw new Error(`${ligne} : le montant demandé doit être supérieur à 0.`);
    if (!statut) throw new Error(`${ligne} : statut inconnu « ${txt(d["statut"])} ».`);
    if (!/^\d{4}-\d{2}$/.test(mois)) throw new Error(`${ligne} : mois de suivi invalide (format AAAA-MM attendu).`);
    if (out.montant_valide != null && Number.isNaN(out.montant_valide)) out.montant_valide = null;
    if (!montantValideOk(out.statut, out.montant_demande, out.montant_valide))
      throw new Error(`${ligne} : montant validé requis (> 0 et ≤ montant demandé) pour ce statut.`);
    const cle = [out.nom, out.prenom, out.telephone, out.objet].map((s) => s.toLowerCase().replace(/\s+/g, " ")).join("|");
    if (vus.has(cle)) throw new Error(`${ligne} : doublon détecté (${out.prenom} ${out.nom}, ${out.objet}).`);
    vus.add(cle);
    return out;
  });
  const traces = Array.isArray(raw) ? [] : ((obj["traces_reports"] as Trace[] | undefined) ?? []);
  const objectifs = Array.isArray(raw) ? [] : ((obj["objectifs"] as Objectif[] | undefined) ?? []);
  return {
    dossiers,
    notes_dossiers: normaliserNotes(Array.isArray(raw) ? undefined : obj["notes_dossiers"], dossiers.map((d) => d.id)),
    traces_reports: traces.map((t) => ({
      id: txt(t.id) || crypto.randomUUID(),
      dossier_id: txt(t.dossier_id),
      mois_quitte: txt(t.mois_quitte),
      statut_au_depart: normStatut(t.statut_au_depart) ?? txt(t.statut_au_depart),
      montant_demande: Number(t.montant_demande) || 0,
      created_at: txt(t.created_at) || new Date().toISOString(),
    })),
    objectifs: objectifs
      .map((o) => ({ mois: txt(o.mois), montant_objectif: Number(o.montant_objectif) }))
      .filter((o) => /^\d{4}-\d{2}$/.test(o.mois) && o.montant_objectif > 0),
  };
}
