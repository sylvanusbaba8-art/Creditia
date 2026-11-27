import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Suivi Crédit" },
      { name: "description", content: "Suivez vos dossiers de crédit, reports et objectifs de décaissement." },
      { property: "og:title", content: "Suivi Crédit" },
      { property: "og:description", content: "Suivez vos dossiers de crédit, reports et objectifs de décaissement." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    throw redirect({ to: data.user ? "/tableau-de-bord" : "/auth" });
  },
});