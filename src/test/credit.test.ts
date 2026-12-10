import { describe, expect, it } from "vitest";
import { normaliserImport, peutReporter, progressionPeriode, statsParStatut, formatFCFA, extraireTelephones, joindreTelephones, lienAppel, filtrer, type Dossier } from "@/lib/credit";

const base: Dossier = { id: "1", created_at: "", nom: "Koffi", prenom: "Ama", telephone: "01", objet: "Commerce", montant_demande: 100000, montant_valide: null, statut: "En attente de montage", mois_suivi: "2026-10", est_reporte: false };

describe("règles de crédit", () => {
  it("conserve plusieurs numéros séparés et leurs liens d’appel individuels", () => {
    const numeros = ["+225 07 12 34 56 78", "01 23 45 67 89", "05 98 76 54 32"];
    const telephone = joindreTelephones(numeros);
    expect(extraireTelephones(telephone)).toEqual(numeros);
    expect(extraireTelephones(telephone).map(lienAppel)).toEqual(["tel:+2250712345678", "tel:0123456789", "tel:0598765432"]);
    expect(filtrer([{ ...base, telephone }], "05 98")).toHaveLength(1);
  });
  it("sépare les numéros existants sans découper les espaces ni les tirets", () => {
    expect(extraireTelephones("07-12-34-56-78 / 01 23 45 67 89, 05 98 76 54 32\n+225 02 34 56 78 90;")).toEqual(["07-12-34-56-78", "01 23 45 67 89", "05 98 76 54 32", "+225 02 34 56 78 90"]);
    expect(extraireTelephones(base.telephone)).toEqual(["01"]);
  });
  it("préserve tous les numéros lors d’une restauration", () => {
    const telephone = joindreTelephones(["07 12 34 56 78", "01 23 45 67 89"]);
    expect(normaliserImport([{ ...base, telephone }]).dossiers[0]?.telephone).toBe(telephone);
  });
  it("recherche sans restreindre les dossiers au mois affiché", () => {
    const ancien = { ...base, id: "2", mois_suivi: "2025-03" };
    expect(filtrer([base, ancien], "Koffi").map((d) => d.mois_suivi)).toEqual(["2026-10", "2025-03"]);
  });
  it("formate en FCFA sans décimales", () => {
    expect(formatFCFA(1500000.6).replace(/\s/g, " ")).toBe("1 500 001 FCFA");
  });
  it("report autorisé seulement à partir du 1er du mois suivant", () => {
    expect(peutReporter(base, new Date(2026, 9, 31))).toBe(false);
    expect(peutReporter(base, new Date(2026, 10, 1))).toBe(true);
  });
  it("report interdit pour un dossier validé", () => {
    expect(peutReporter({ ...base, statut: "Dossiers décaissés" }, new Date(2026, 11, 1))).toBe(false);
  });
  it("les traces comptent dans leur statut de départ", () => {
    const s = statsParStatut([base], [{ id: "t", dossier_id: "2", mois_quitte: "2026-10", statut_au_depart: "Dossiers montés", montant_demande: 50000, created_at: "" }]);
    expect(s.lignes[1]?.nombre).toBe(1);
    expect(s.lignes[0]?.part).toBe(50);
    expect(s.totalDemande).toBe(150000);
  });
  it("progression sur 3 mois additionne objectifs et décaissements", () => {
    const ds = [{ ...base, statut: "Dossiers décaissés", montant_valide: 80000 }, { ...base, id: "2", mois_suivi: "2026-08", statut: "Dossiers décaissés", montant_valide: 40000 }];
    const p = progressionPeriode(ds, [{ mois: "2026-10", montant_objectif: 100000 }, { mois: "2026-09", montant_objectif: 20000 }], "2026-10", 3);
    expect(p).toEqual({ objectif: 120000, decaisse: 120000, pourcentage: 100 });
  });
  it("import : mappe les anciens champs et codes statuts", () => {
    const r = normaliserImport([{ nom: " A ", prenom: "B", numero: "07", objet: "X", montantDemande: 10, montantValide: 5, statut: "decaisse", mois: "2026-11", originalMois: "2026-10" }]);
    expect(r.dossiers[0]).toMatchObject({ nom: "A", telephone: "07", montant_demande: 10, montant_valide: 5, statut: "Dossiers décaissés", mois_suivi: "2026-11", est_reporte: true });
  });
  it("import : refuse les doublons", () => {
    const d = { nom: "A", prenom: "B", telephone: "1", objet: "X", montant_demande: 10, mois_suivi: "2026-11" };
    expect(() => normaliserImport([d, { ...d, nom: " a " }])).toThrow(/doublon/);
  });
});
