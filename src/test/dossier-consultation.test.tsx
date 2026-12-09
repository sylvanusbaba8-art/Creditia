import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DossierDialog } from "@/components/credit/DossierDialog";
import type { Dossier } from "@/lib/credit";

vi.mock("@/components/credit/NotesDossier", () => ({
  NotesDossier: () => <textarea aria-label="Nouvelle note" />,
}));

afterEach(cleanup);

const dossier: Dossier = { id: "1", created_at: "", nom: "Koffi", prenom: "Ama", telephone: "+225 07 12 34 56 78", objet: "Commerce", montant_demande: 100000, montant_valide: null, statut: "En attente de montage", mois_suivi: "2026-12", est_reporte: false };

describe("consultation et édition du dossier", () => {
  it("ne permet de saisir que la note en consultation", () => {
    const onSave = vi.fn();
    render(<DossierDialog open initial={dossier} onOpenChange={vi.fn()} onSave={onSave} />);
    const champs = screen.getAllByRole("textbox");
    expect(champs).toHaveLength(1);
    fireEvent.change(champs[0] ?? screen.getByLabelText("Nouvelle note"), { target: { value: "Client contacté" } });
    expect(screen.getByLabelText("Nouvelle note")).toHaveValue("Client contacté");
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("demande l'édition uniquement au clic sur le crayon", () => {
    const onEdit = vi.fn();
    const onSave = vi.fn();
    render(<DossierDialog open initial={dossier} onEdit={onEdit} onOpenChange={vi.fn()} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Modifier le dossier" }));
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("permet de modifier les informations après activation de l'édition", () => {
    render(<DossierDialog open initial={dossier} mode="edition" onOpenChange={vi.fn()} onSave={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Baba" } });
    expect(screen.getByLabelText("Nom")).toHaveValue("Baba");
    expect(screen.getByLabelText("Montant demandé (FCFA)")).toHaveValue(100000);
  });

  it("conserve la saisie pour la création d'un nouveau dossier", () => {
    render(<DossierDialog open initial={null} onOpenChange={vi.fn()} onSave={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Baba" } });
    expect(screen.getByLabelText("Nom")).toHaveValue("Baba");
  });
});