# PokeIdle Hub

Central pessoal de gerenciamento de até quatro contas do PokeIdle, canais Twitch/Kick, calculadora de Hunt e boosts. Interface em português, compacta e escura, com demonstração identificada e persistência apenas local. Não possui autenticação própria, assinaturas ou serviços de dados em nuvem.

## Tecnologias
React 19, TypeScript, TanStack Start/Router, Vite, Tailwind CSS 4, shadcn/Radix, Lucide, Zustand, Zod, Vitest. O ambiente Lovable utiliza TanStack Start; a interface mantém a separação necessária para Electron.

## Instalação e execução
```sh
bun install
bun run dev
bun run test --maxWorkers=2
bun run build
```

## Organização
- `src/routes`: seis páginas e layout raiz.
- `src/components/hub`: interface modular, formulários, players persistentes e controles.
- `src/stores/hub.ts`: estado, armazenamento local, notificações e relógio.
- `src/services/domain.ts`: contratos, regras, validação, interpretação de canais e exportações.
- `src/adapters/desktop.ts`: contrato DesktopBridge e funções web/desktop.
- `src/test`: testes de regras e navegação.

## Serviços e adapters
AccountService é representado pelas operações validadas de contas; BoostService pelas regras de estado/tempo; LiveService pela interpretação de URLs e players oficiais; Settings/StorageService pelo store local validado; NotificationService pelo relógio e avisos deduplicados. BrowserSession/WindowManager/Performance são contratos de DesktopBridge, não implementações nativas falsas. Os componentes chamam as operações locais ou o adapter, sem importar Electron.

## Demonstração
Na primeira abertura são criados quatro perfis, canais fictícios e boosts de exemplo. Indicadores DEMO diferenciam esses registros. Níveis/Pokémon são informações manuais, não telemetria do jogo. Contas não são realmente conectadas. RAM/CPU permanecem indisponíveis. Em Configurações é possível exportar dados, limpar tudo e restaurar exemplos. A URL inicial do jogo é um exemplo editável e deve ser confirmada pelo usuário.

## Versão web
- Contas não têm sessões isoladas: os navegadores compartilham cookies por origem. A abertura de perfis reais exige desktop. Links oficiais abrem uma aba normal, sem garantia de isolamento.
- Hunt abre a calculadora HTTPS fornecida pelo usuário em nova aba, sem inventar cálculos nem depender de iframe.
- Canais reais usam iframes oficiais Twitch/Kick, montados no layout raiz e visíveis ao navegar. Não há garantia de disponibilidade, login, pontos ou recompensas. Os controles de reprodução, volume e qualidade são os dos próprios players; o controle de áudio geral aplica-se aos estados locais/demonstração e não controla iframes oficiais já carregados.
- Players iniciam sem autoplay e silenciados; use os controles oficiais para ouvir. O ambiente de preview pode impedir incorporações. Twitch exige HTTPS, parent e dimensões mínimas; consulte https://dev.twitch.tv/docs/embed/ e https://dev.twitch.tv/docs/embed/video-and-clips/. Kick: https://help.kick.com/en/articles/8010826-how-to-embed-your-kick-livestream.
- Janelas no topo, monitores, cookies, aceleração, telemetria e notificações Windows dependem de Electron.
- Configurações são salvas no LocalStorage `pokeidle-hub-v1`. Não são exportados cookies, senhas ou tokens. Notificações são internas à sessão atual.

Consulte `ELECTRON_INTEGRATION.md` para o plano desktop, contratos e checklist. Nenhum instalador Windows foi gerado nesta fase.
