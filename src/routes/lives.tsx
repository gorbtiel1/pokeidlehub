import { createFileRoute } from "@tanstack/react-router";
import { Lives } from "@/components/hub/lives";
export const Route = createFileRoute("/lives")({
  head: () => ({
    meta: [
      { title: "Lives · PokeIdle Hub" },
      { name: "description", content: "Gerencie lives na sua central pessoal PokeIdle Hub." },
      { property: "og:title", content: "Lives · PokeIdle Hub" },
      { property: "og:description", content: "Gerencie lives na sua central pessoal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Lives,
});
