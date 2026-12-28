import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/hub/dashboard";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard · PokeIdle Hub" },
      {
        name: "description",
        content: "Todas as suas jornadas em uma central local: contas, lives e boosts do PokeIdle.",
      },
      { property: "og:title", content: "Dashboard · PokeIdle Hub" },
      { property: "og:description", content: "Todas as suas jornadas em uma central local." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
