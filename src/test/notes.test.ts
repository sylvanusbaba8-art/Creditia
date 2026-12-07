import { describe, expect, it } from "vitest";
import { contenuNote, normaliserNotes } from "@/lib/notes";
import { normaliserImport } from "@/lib/credit";

const dossier = { id: "d1", nom: "Koffi", prenom: "Ama", telephone: "07", objet: "Commerce", montant_demande: 100000, mois_suivi: "2026-12" };
const note = { id: "n1", dossier_id: "d1", auteur: "Ama", contenu: "Client appelé, pièces attendues.", created_at: "2026-12-07T10:36:00Z" };
describe("journal simple des dossiers", () => {
  it("refuse une note vide", () => { expect(() => contenuNote(" \n ")).toThrow(); });
  it("préserve texte, auteur, date et rattachement dans une sauvegarde", () => {
    expect(normaliserImport({ dossiers: [dossier], notes_dossiers: [note] }).notes_dossiers).toEqual([note]);
  });
  it("accepte les anciennes sauvegardes sans notes", () => {
    expect(normaliserImport([dossier]).notes_dossiers).toEqual([]);
  });
  it("refuse une note rattachée à un dossier absent", () => {
    expect(() => normaliserNotes([note], ["autre"])).toThrow();
  });
});