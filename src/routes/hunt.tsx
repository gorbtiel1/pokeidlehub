import { createFileRoute } from "@tanstack/react-router";
import { Hunt } from "@/components/hub/hunt";
export const Route = createFileRoute("/hunt")({
  head: () => ({
    meta: [
      { title: "Hunt · PokeIdle Hub" },
      { name: "description", content: "Gerencie hunt na sua central pessoal PokeIdle Hub." },
      { property: "og:title", content: "Hunt · PokeIdle Hub" },
      { property: "og:description", content: "Gerencie hunt na sua central pessoal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Hunt,
});
