import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "creditia — Suivi des dossiers de crédit" },
      { name: "description", content: "Suivez vos dossiers de crédit, reports et objectifs de décaissement avec creditia." },
      { property: "og:title", content: "creditia — Suivi des dossiers de crédit" },
      { property: "og:description", content: "Suivez vos dossiers de crédit, reports et objectifs de décaissement avec creditia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    throw redirect({ to: data.user ? "/tableau-de-bord" : "/auth" });
  },
});