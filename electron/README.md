# PokeIdle Hub — desktop experimental

Esta branch adiciona o runtime Electron de desenvolvimento. O Lovable continua usando o mesmo projeto TanStack Start e não precisa de Electron na hospedagem.

## Teste no Windows 10/11

Instale Node.js atual e Bun. Abra PowerShell na pasta do repositório:

    git checkout desktop/electron-mvp
    bun install
    cd electron
    npm install
    npm test
    npm start

A interface inicia localmente, com Vite em 127.0.0.1:4179. Ela usa a mesma UI do Lovable. Não abra esse endereço na rede nem execute um servidor diferente nessa porta. Esta fase é de desenvolvimento, ainda não é um instalador ou build de produção.

- Contas: edite o perfil, confirme a URL real do jogo, desmarque "Usar somente demonstração", salve e abra a sessão. Cada conta tem uma partição persistente diferente. A janela Contas organiza as páginas em mosaico; o login ocorre na página original.
- Lives: cadastre canais reais; abra os canais para view em mosaico na janela Lives. Use "Manter no topo" e dimensione a janela ou mova para outro monitor. As páginas completas oficiais têm seus controles de áudio, qualidade e chat. Não há garantia de pontos ou recompensas, nem alteração de visibilidade.
- Hunt: informe a URL HTTPS original da ferramenta. A página abre em uma janela própria.
- Fechar uma janela nativa encerra suas páginas, mas não limpa cookies. O estado de abertura é atualizado na UI.
- Navegação de conteúdo remoto tem restrições por origem e popups são bloqueados no MVP. Se login legítimo precisar de uma origem adicional, valide o domínio antes de ampliar a lista. Não desative as proteções de segurança.
- Configurações e dados da UI ficam no armazenamento local do Chromium; perfis usam cookies persistentes no diretório do aplicativo. Não existe servidor externo de dados.
- Ainda pendentes: instalador Windows, build de produção TanStack, restauração de posição das janelas, layout nativo principal ampliado, integração completa de performance e controles nativos, validação de logins/pontos e execução real no Windows.

## Verificações

    npm test

Os testes cobrem isolamento lógico de partições, validação de URLs/navegação e geometria do mosaico. Não simulam logins, players ou comportamento real de recompensas.
