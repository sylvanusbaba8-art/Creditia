import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider, ThemeToggle } from "@/components/theme";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});
afterEach(cleanup);

describe("Choix jour/nuit", () => {
  it("starts in night mode and switches in both directions", () => {
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Passer en mode jour" }));
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(localStorage.getItem("suivi-credit-theme")).toBe("light");
    fireEvent.click(screen.getByRole("button", { name: "Passer en mode nuit" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("suivi-credit-theme")).toBe("dark");
  });

  it("restores the saved day mode", () => {
    localStorage.setItem("suivi-credit-theme", "light");
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });
});