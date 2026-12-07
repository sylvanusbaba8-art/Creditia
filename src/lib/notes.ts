export type NoteDossier = { id: string; dossier_id: string; auteur: string; contenu: string; created_at: string };

export function contenuNote(valeur: string): string {
  const contenu = valeur.trim();
  if (!contenu) throw new Error("La note ne peut pas être vide.");
  return contenu;
}

export function normaliserNotes(raw: unknown, dossierIds: string[]): NoteDossier[] {
  if (raw == null) return [];
  if (!Array.isArray(raw)) throw new Error("Le journal de notes est invalide.");
  const ids = new Set<string>();
  return raw.map((valeur: unknown) => {
    if (!valeur || typeof valeur !== "object") throw new Error("Note invalide.");
    const n = valeur as Record<string, unknown>;
    const dossier_id = String(n["dossier_id"] ?? "");
    if (!dossierIds.includes(dossier_id)) throw new Error("Une note est rattachée à un dossier absent.");
    const id = String(n["id"] ?? "") || crypto.randomUUID();
    if (ids.has(id)) throw new Error("Identifiant de note en double.");
    ids.add(id);
    const created_at = String(n["created_at"] ?? "") || new Date().toISOString();
    if (!Number.isFinite(Date.parse(created_at))) throw new Error("Date de note invalide.");
    if (typeof n["contenu"] !== "string") throw new Error("Contenu de note invalide.");
    return { id, dossier_id, auteur: String(n["auteur"] ?? ""), contenu: contenuNote(n["contenu"]), created_at };
  });
}