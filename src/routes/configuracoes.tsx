import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/components/hub/settings";
export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações · PokeIdle Hub" },
      {
        name: "description",
        content: "Gerencie configurações na sua central pessoal PokeIdle Hub.",
      },
      { property: "og:title", content: "Configurações · PokeIdle Hub" },
      { property: "og:description", content: "Gerencie configurações na sua central pessoal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});
