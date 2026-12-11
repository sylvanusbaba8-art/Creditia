import { joindreTelephones } from "@/lib/credit";

export type Contact = { nom: string; prenom: string; telephone: string };
export type Caution = Contact & { id: string };

export function normaliserContact(contact: Contact): Contact {
  const out = { nom: contact.nom.trim(), prenom: contact.prenom.trim(), telephone: joindreTelephones([contact.telephone]) };
  if (!out.nom || !out.prenom || !out.telephone) throw new Error("Renseignez le nom, les prénoms et au moins un téléphone pour chaque contact.");
  if (out.nom.length > 100 || out.prenom.length > 100 || out.telephone.length > 1000) throw new Error("Les coordonnées du contact sont trop longues.");
  return out;
}

export function normaliserCautions(raw: unknown): Caution[] {
  if (raw == null) return [];
  if (!Array.isArray(raw)) throw new Error("Liste de cautions invalide.");
  const ids = new Set<string>();
  return raw.map((c: unknown) => {
    if (!c || typeof c !== "object") throw new Error("Caution invalide.");
    const v = c as Record<string, unknown>;
    const id = String(v["id"] ?? "") || crypto.randomUUID();
    if (ids.has(id)) throw new Error("Identifiant de caution en double.");
    ids.add(id);
    return { id, ...normaliserContact({ nom: String(v["nom"] ?? ""), prenom: String(v["prenom"] ?? ""), telephone: String(v["telephone"] ?? "") }) };
  });
}