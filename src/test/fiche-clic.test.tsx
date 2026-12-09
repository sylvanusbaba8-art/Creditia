import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Kanban, Tableau } from "@/components/credit/Vues";
import { type Dossier } from "@/lib/credit";

afterEach(cleanup);

const dossier: Dossier = { id: "1", created_at: "", nom: "Koffi", prenom: "Ama", telephone: "+225 07 12 34 56 78 ; 01 23 45 67 89", objet: "Commerce", montant_demande: 100000, montant_valide: null, statut: "En attente de montage", mois_suivi: "2026-12", est_reporte: false };

const actions = () => ({ onOpen: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn(), onReport: vi.fn(), onMove: vi.fn() });

describe("ouverture de la fiche au clic sur une carte", () => {
  it("ouvre la fiche kanban quand on clique la carte", () => {
    const a = actions();
    render(<Kanban dossiers={[dossier]} a={a} />);
    const objet = screen.getByText("Commerce");
    fireEvent.click(objet);
    expect(a.onOpen).toHaveBeenCalledWith(dossier);
    expect(a.onEdit).not.toHaveBeenCalled();
  });

  it("ouvre la fiche depuis le nom du client", () => {
    const a = actions();
    render(<Kanban dossiers={[dossier]} a={a} />);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir la fiche de Ama Koffi" }));
    expect(a.onOpen).toHaveBeenCalledWith(dossier);
    expect(a.onEdit).not.toHaveBeenCalled();
  });

  it("n'ouvre pas la fiche depuis un numéro ou le statut", () => {
    const a = actions();
    render(<Kanban dossiers={[dossier]} a={a} />);
    const appel = screen.getAllByRole("link")[0];
    if (!appel) throw new Error("Lien d’appel absent");
    appel.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(appel);
    fireEvent.click(screen.getByRole("combobox", { name: "Déplacer vers" }));
    expect(a.onOpen).not.toHaveBeenCalled();
    expect(a.onEdit).not.toHaveBeenCalled();
  });

  it("ouvre la fiche depuis la carte mobile du tableau", () => {
    const a = actions();
    render(<Tableau dossiers={[dossier]} a={a} />);
    const objet = screen.getAllByText("Commerce")[0];
    if (!objet) throw new Error("Carte mobile absente");
    fireEvent.click(objet);
    expect(a.onOpen).toHaveBeenCalledWith(dossier);
    expect(a.onEdit).not.toHaveBeenCalled();
  });
  it("réserve l'édition au crayon sans ouvrir la consultation", () => {
    const a = actions();
    render(<Kanban dossiers={[dossier]} a={a} />);
    fireEvent.click(screen.getByRole("button", { name: "Modifier Ama Koffi" }));
    expect(a.onEdit).toHaveBeenCalledWith(dossier);
    expect(a.onOpen).not.toHaveBeenCalled();
  });
});
