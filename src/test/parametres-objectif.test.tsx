import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ParametresObjectif } from "@/components/credit/ParametresObjectif";

afterEach(cleanup);

describe("paramètres de l’objectif mensuel", () => {
  it("enregistre le montant pour le mois ouvert dans les paramètres", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();
    render(<ParametresObjectif mois="2026-12" objectif={1000000} onClose={onClose} onSave={onSave} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2500000" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(onSave).toHaveBeenCalledExactlyOnceWith("2026-12", 2500000);
  });

  it("annuler conserve l’objectif existant sans sauvegarder", () => {
    const onSave = vi.fn();
    const onClose = vi.fn();
    render(<ParametresObjectif mois="2026-12" objectif={1000000} onClose={onClose} onSave={onSave} />);
    fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2500000" } });
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("conserve la saisie et la fenêtre si la sauvegarde échoue", async () => {
    const onClose = vi.fn();
    render(<ParametresObjectif mois="2026-12" objectif={1000000} onClose={onClose} onSave={vi.fn().mockResolvedValue(false)} />);
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await screen.findByRole("alert");
    expect(screen.getByRole("spinbutton")).toHaveValue(1000000);
    expect(onClose).not.toHaveBeenCalled();
  });
});