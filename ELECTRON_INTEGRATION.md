# Integração Electron — PokeIdle Hub

## Escopo
A interface web está separada dos contratos nativos. Este documento é o roteiro para implementar e validar o runtime Electron; não declara que as sessões nativas já funcionam. O ambiente Lovable usa TanStack Start, não um index.html SPA. Nunca usar loadFile no output TanStack.

## Estrutura sugerida
```text
electron/
  main/       inicialização, protocolo local, ciclo de vida
  preload/    contextBridge e métodos explicitamente permitidos
  sessions/   partições, permissões e limpeza
  views/      WebContentsView e bounds
  windows/    contas, lives, Hunt, restauração
  ipc/        schemas e handlers autorizados
  services/   storage, notificações e desempenho
```

## Contrato canônico
`src/adapters/desktop.ts` contém a interface TypeScript completa DesktopBridge, disponibilizada exclusivamente para a interface confiável por `window.pokeidleHub`.

Métodos: createSession, openPage, closePage, reloadPage, navigate, setBounds, setVisible, openWindow, setZoom, setMuted, clearSession, getStatus, getPerformance, saveSettings, restoreSessions, notify e setAlwaysOnTop. Retornos assíncronos. `version` permite negociar capacidades. O adapter verifica a presença da bridge; no navegador as operações nativas devem mostrar indisponibilidade, não simular sucesso.

## Sessões
- `persist:pokeidle-account-1` a `persist:pokeidle-account-4`
- `persist:twitch`, `persist:kick`, `persist:hunt`

Criar `session.fromPartition` antes do conteúdo remoto. Cada conta usa seus próprios cookies, cache, LocalStorage e IndexedDB. Login apenas na página original. Não copiar cookies entre partições. Não armazenar senhas em Electron Store. A limpeza exige confirmação e deve identificar a partição.

## WebContentsView
Manter registry por ID independente do ciclo de vida React. Criar uma única view por perfil aberto, usar setBounds no resize e não recarregar ao navegar. IDs e partições são restritos. Attach/detach organiza a visualização sem destruir a view. Transmissões devem permanecer efetivamente visíveis, preferencialmente numa janela de lives dedicada, não em views invisíveis para acumular recompensas. A elegibilidade é determinada pelas plataformas.

## Janelas
Manager para janela principal, lives, contas e Hunt. Persistir bounds e display ID, validar monitores disponíveis e reposicionar para área visível se um monitor foi removido. Implementar sempre no topo, modo compacto, foco e restauração. Guardar a disposição junto com os dados. Nunca fechar sessões silenciosamente para economizar recursos.

## IPC
Cada método tem canal `hub:<method>`, esquema estrito e validação no main. Validar sender, frame e origem da interface confiável. Eventos `hub:page-status`, `hub:page-error`, `hub:performance`, `hub:session-closed`, `hub:window-bounds`, com subscribe/unsubscribe explícitos no preload. Métodos não expõem ipcRenderer, filesystem, shell ou process. Limitar partições, IDs, zoom e dimensões. Bloquear URLs que não sejam HTTPS ou que tenham usuário/senha. Manter uma lista de hosts legitimamente necessários a cada módulo; redirecionamentos de autenticação precisam de revisão.

## Segurança
- contextIsolation true, nodeIntegration false, sandbox true para conteúdo remoto.
- Preload privilegiado apenas na UI local; nenhum preload de bridge nas views externas.
- Permissões negadas por padrão; prompts apenas para capacidades justificadas.
- setWindowOpenHandler validando destinos; links oficiais externos abrem no sistema com protocolos permitidos.
- Interceptar navegação, impedir file/javascript/data e restringir origem da UI.
- CSP adequada, sem contornar CSP/X-Frame-Options das plataformas.
- Sem presença falsa, cliques automáticos ou garantias de pontos.

## Persistência
Implementar StorageService via Electron Store ou arquivo local validado, com escrita atômica e migração versionada. Importar apenas a estrutura whitelist do schema; nunca importar cookies/tokens/senhas. Migrar preferências web por exportação JSON explícita (origens web e desktop não compartilham LocalStorage). Preservar partições durante upgrades.

## Build e distribuição Windows
Servir o output TanStack Start por servidor HTTP de loopback validando Host e origem; executar o handler de `dist/server` e servir `dist/client`, em vez de `loadFile`. UI não precisa de segredos. Build online hospedado só é necessário se forem adicionados serviços que exigem segredos ou login gerenciado.

Para a etapa desktop local Windows, instalar Electron e configurar ferramenta de distribuição no ambiente apropriado. O documento original pede Electron Builder/NSIS: executar no Windows (configurar appId, productName PokeIdle Hub, target NSIS x64, Windows 10/11, ícone, diretório de artefatos, assinatura). Adicionar scripts de build desktop e empacotamento somente após validar o runtime. Na sandbox Lovable usar @electron/packager para ZIP portátil: electron-builder/7zip não é compatível aqui. Não anunciar ZIP como instalador .exe. Aplicações não assinadas exibem aviso de editor desconhecido.

## Checklist de testes antes do instalador
- Quatro logins reais diferentes; isolamento confirmado por reinicialização.
- Nenhum segredo no código empacotado ou exports.
- Persistência de cookies e migração de preferências.
- Troca de módulos sem reload/destruição de views.
- Twitch/Kick oficiais: reprodução, áudio, login e regras verificadas.
- Hunt original, zoom, navegação e janelas independentes.
- Redimensionamento, quatro layouts, monitores removidos e restauração de bounds.
- IPC recusando caller remoto, IDs/partições inválidos e URLs maliciosas.
- RAM/CPU reais sem valores fictícios; notificações Windows.
- Limpeza por partição sem afetar outras contas.
- Instalação, upgrade e desinstalação em Windows 10 e 11.
