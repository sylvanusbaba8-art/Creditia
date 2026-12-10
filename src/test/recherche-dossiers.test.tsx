import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RechercheDossiers } from "@/components/credit/RechercheDossiers";
import { type Dossier } from "@/lib/credit";

afterEach(cleanup);
const dossier: Dossier = { id: "1", created_at: "", nom: "Koffi", prenom: "Ama", telephone: "+225 07 12 34 56 78 ; 01 23 45 67 89", objet: "Commerce", montant_demande: 100000, montant_valide: null, statut: "En attente de montage", mois_suivi: "2026-12", est_reporte: false };

describe("suggestions de dossiers", () => {
  it("retrouve des dossiers de mois différents et affiche leur mois", () => {
    const ancien = { ...dossier, id: "2", nom: "N’Guessan", prenom: "Koffi", mois_suivi: "2025-03" };
    render(<RechercheDossiers value="o" onChange={vi.fn()} dossiers={[dossier, ancien]} onOpen={vi.fn()} />);
    fireEvent.focus(screen.getByRole("textbox"));
    expect(screen.getByRole("status")).toHaveTextContent("2 dossiers trouvés · Tous les mois");
    expect(screen.getByRole("button", { name: "Ouvrir le dossier de Ama Koffi" })).toHaveTextContent("Décembre 2026");
    expect(screen.getByRole("button", { name: "Ouvrir le dossier de Koffi N’Guessan" })).toHaveTextContent("Mars 2025");
    expect(screen.getByRole("textbox")).toHaveAttribute("placeholder", "Rechercher un dossier, tous mois confondus…");
  });
  it("ouvre directement le dossier sélectionné", () => {
    const onOpen = vi.fn();
    render(<RechercheDossiers value="Koffi" onChange={vi.fn()} dossiers={[dossier]} onOpen={onOpen} />);
    fireEvent.focus(screen.getByRole("textbox"));
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le dossier de Ama Koffi" }));
    expect(onOpen).toHaveBeenCalledWith(dossier);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
  it("permet chaque appel sans ouvrir le dossier", () => {
    const onOpen = vi.fn();
    render(<RechercheDossiers value="Koffi" onChange={vi.fn()} dossiers={[dossier]} onOpen={onOpen} />);
    fireEvent.focus(screen.getByRole("textbox"));
    const appels = screen.getAllByRole("link");
    expect(appels.map((a) => a.getAttribute("href"))).toEqual(["tel:+2250712345678", "tel:0123456789"]);
    const appel = appels[0];
    if (!appel) throw new Error("Lien d’appel absent");
    appel.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(appel);
    expect(onOpen).not.toHaveBeenCalled();
  });
  it("efface la recherche et ferme les suggestions avec Échap", () => {
    const onChange = vi.fn();
    render(<RechercheDossiers value="Koffi" onChange={onChange} dossiers={[dossier]} onOpen={vi.fn()} />);
    fireEvent.focus(screen.getByRole("textbox"));
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Effacer la recherche" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});