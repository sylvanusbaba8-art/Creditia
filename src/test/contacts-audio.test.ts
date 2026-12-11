import { describe, it, expect } from "vitest";
import { normaliserCautions, normaliserContact } from "@/lib/contacts";
import { normaliserImport, lienAppel } from "@/lib/credit";
import { sourceAudio, validerAudio } from "@/lib/audio";

const d = { id: "d1", nom: "Baba", prenom: "Sylvanus", telephone: "07", objet: "Commerce", montant_demande: 100000, mois_suivi: "2026-12" };
describe("contacts et notes vocales", () => {
  it("conserve plusieurs téléphones du contact d’urgence avec des appels directs", () => {
    const c = normaliserContact({ nom: " Baba ", prenom: " Ama ", telephone: "+225 01 02;07 08" });
    expect(c).toEqual({ nom: "Baba", prenom: "Ama", telephone: "+225 01 02 ; 07 08" });
    expect(lienAppel("+225 01 02")).toBe("tel:+2250102");
  });
  it("conserve plusieurs cautions distinctes dans les sauvegardes", () => {
    const cautions = [{ id: "c1", nom: "A", prenom: "Ama", telephone: "01;02" }, { id: "c2", nom: "B", prenom: "Koffi", telephone: "03" }];
    const resultat = normaliserImport({ dossiers: [{ ...d, urgence_nom: "Baba", urgence_prenom: "Ama", urgence_telephone: "01;02", cautions }] }).dossiers[0];
    expect(resultat?.cautions).toEqual(normaliserCautions(cautions));
    expect(resultat?.urgence_telephone).toBe("01 ; 02");
  });
  it("refuse une caution incomplète au lieu de perdre les coordonnées", () => {
    expect(() => normaliserCautions([{ nom: "Baba", prenom: "Ama", telephone: "" }])).toThrow();
  });
  it("préserve l’audio réécoutable sans texte et son rattachement dans une sauvegarde", () => {
    const audio = validerAudio("YWJj", "audio/webm;codecs=opus");
    const n = { id: "n1", dossier_id: "d1", auteur: "Agent", contenu: "", created_at: "2026-12-11T06:48:00Z", ...audio };
    expect(normaliserImport({ dossiers: [d], notes_dossiers: [n] }).notes_dossiers).toEqual([n]);
    expect(sourceAudio(audio)).toBe("data:audio/webm;base64,YWJj");
  });
  it("refuse du contenu non audio et des enregistrements corrompus", () => {
    expect(() => validerAudio("YWJj", "text/html")).toThrow();
    expect(() => validerAudio("<script>", "audio/webm")).toThrow();
  });
  it("garde les anciens dossiers compatibles sans contacts ni cautions", () => {
    const out = normaliserImport([d]).dossiers[0];
    expect(out?.cautions).toEqual([]); expect(out?.urgence_nom).toBeNull();
  });
});