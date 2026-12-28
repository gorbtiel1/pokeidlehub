import { createFileRoute } from "@tanstack/react-router";
import { Boosts } from "@/components/hub/boosts";
export const Route = createFileRoute("/boosts")({
  head: () => ({
    meta: [
      { title: "Boosts · PokeIdle Hub" },
      { name: "description", content: "Gerencie boosts na sua central pessoal PokeIdle Hub." },
      { property: "og:title", content: "Boosts · PokeIdle Hub" },
      { property: "og:description", content: "Gerencie boosts na sua central pessoal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Boosts,
});
