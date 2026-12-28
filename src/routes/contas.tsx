import { createFileRoute } from "@tanstack/react-router";
import { Accounts } from "@/components/hub/accounts";
export const Route = createFileRoute("/contas")({
  head: () => ({
    meta: [
      { title: "Contas · PokeIdle Hub" },
      { name: "description", content: "Gerencie contas na sua central pessoal PokeIdle Hub." },
      { property: "og:title", content: "Contas · PokeIdle Hub" },
      { property: "og:description", content: "Gerencie contas na sua central pessoal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Accounts,
});
