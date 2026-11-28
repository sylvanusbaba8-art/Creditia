import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Landmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle } from "@/components/theme";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Connexion — Suivi Crédit" },
      { name: "description", content: "Connectez-vous pour accéder au suivi des dossiers de crédit." },
      { property: "og:title", content: "Connexion — Suivi Crédit" },
      { property: "og:description", content: "Connectez-vous pour accéder au suivi des dossiers de crédit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/tableau-de-bord" });
  },
  component: AuthPage,
});

const schema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide").max(255),
  password: z.string().min(6, "6 caractères minimum").max(72),
  nom: z.string().trim().max(80).optional(),
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ email: f.get("email"), password: f.get("password"), nom: f.get("nom") ?? undefined });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Formulaire invalide"); return; }
    setBusy(true);
    const { email, password, nom } = parsed.data;
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) { toast.error("Identifiants incorrects ou compte non confirmé."); return; }
      navigate({ to: "/tableau-de-bord", replace: true });
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { display_name: nom || undefined } } });
      setBusy(false);
      if (error) { toast.error(error.message); return; }
      setSent(true);
    }
  }

  return (
    <main className="bg-hero flex min-h-screen items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Landmark /></span>
          <div>
            <h1 className="text-2xl font-semibold">Suivi Crédit</h1>
            <p className="text-sm text-muted-foreground">Dossiers, reports et décaissements</p>
          </div>
        </div>
        <div className="rounded-2xl border bg-card p-6 shadow-card">
          {sent ? (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Vérifiez vos e-mails</h2>
              <p className="text-sm text-muted-foreground">Cliquez sur le lien de confirmation reçu, puis revenez vous connecter.</p>
              <Button variant="outline" className="w-full" onClick={() => { setSent(false); setMode("login"); }}>Retour à la connexion</Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <h2 className="text-lg font-semibold">{mode === "login" ? "Connexion" : "Créer un compte"}</h2>
              {mode === "signup" && (
                <div className="space-y-1.5"><Label htmlFor="nom">Nom affiché</Label><Input id="nom" name="nom" autoComplete="name" /></div>
              )}
              <div className="space-y-1.5"><Label htmlFor="email">E-mail</Label><Input id="email" name="email" type="email" autoComplete="email" required /></div>
              <div className="space-y-1.5"><Label htmlFor="password">Mot de passe</Label><Input id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required /></div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? "Patientez…" : mode === "login" ? "Se connecter" : "Créer le compte"}</Button>
              <button type="button" className="w-full text-sm text-muted-foreground hover:text-foreground" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
                {mode === "login" ? "Pas de compte ? Créer un compte" : "Déjà inscrit ? Se connecter"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}