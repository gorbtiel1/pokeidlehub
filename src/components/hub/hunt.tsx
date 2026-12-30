import { useState } from "react";
import {
  Compass,
  ExternalLink,
  Star,
  Monitor,
  RefreshCw,
  Trash2,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { useHub } from "@/stores/hub";
import { safeUrl } from "@/services/domain";
import { desktopBridge, openExternal } from "@/adapters/desktop";
import { PageTitle, Panel, Empty } from "./shared";
export function Hunt() {
  const s = useHub();
  const [url, setUrl] = useState(s.settings.huntUrl);
  const access = () => {
    const safe = safeUrl(url);
    if (!safe) {
      toast.error("Informe uma URL HTTPS válida da calculadora.");
      return;
    }
    s.configure({ huntUrl: safe });
    const bridge = desktopBridge();
    if (bridge) void bridge.openWindow("hunt", safe, "persist:hunt").catch(() => toast.error("Não foi possível carregar o Hunt no desktop."));
    else openExternal(safe);
  };
  return (
    <>
      <PageTitle
        eyebrow="ENCONTRE A SUA PRÓXIMA ROTA"
        title="Calculadora de hunt"
        description="Acesse a calculadora original e organize suas rotas favoritas."
      />
      <Panel
        title="Navegador de hunt"
        subtitle="Utilize exclusivamente dados e fórmulas verificados do PokeIdle."
      >
        <form
          className="hunt-address"
          onSubmit={(e) => {
            e.preventDefault();
            access();
          }}
        >
          <Compass size={18} />
          <input
            aria-label="URL da calculadora"
            type="url"
            required
            placeholder="Cole a URL HTTPS da calculadora de hunt"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button
            className="icon-button"
            type="button"
            aria-label="Favoritar calculadora"
            onClick={() => {
              const safe = safeUrl(url);
              if (!safe) {
                toast.error("Informe uma URL válida");
                return;
              }
              s.configure({ huntFavorites: [...new Set([...s.settings.huntFavorites, safe])] });
              toast.success("Calculadora adicionada aos favoritos");
            }}
          >
            <Star size={16} />
          </button>
          <button className="btn" type="submit">
            Acessar
            <ArrowUpRight size={14} />
          </button>
        </form>
        <div className="hunt-surface">
          <div className="hunt-orbit">
            <Compass size={48} />
            <i />
            <b />
          </div>
          <h2>Sua melhor rota começa com informação.</h2>
          <p>Cadastre o endereço da calculadora original para consultar suas opções de farm.</p>
          <div className="hunt-feature-grid">
            <span>XP por hora</span>
            <span>Ouro por hora</span>
            <span>Eficiência de farm</span>
            <span>Rotas e regiões</span>
          </div>
          <div className="info-banner">
            <Monitor size={17} />
            <span>
              No navegador, a calculadora abre em uma nova aba. A visualização integrada e o zoom
              independente exigem o desktop.
            </span>
          </div>
          {s.settings.huntUrl && (
            <button className="btn secondary" onClick={access}>
              <ExternalLink size={15} />
              Abrir última calculadora
            </button>
          )}
        </div>
      </Panel>
      <Panel title="Páginas favoritas" subtitle="Suas ferramentas, a um clique.">
        {s.settings.huntFavorites.length ? (
          s.settings.huntFavorites.map((f) => (
            <div className="favorite-row" key={f}>
              <Star size={15} className="text-primary" />
              <button
                className="text-link"
                onClick={() => {
                  setUrl(f);
                  const bridge = desktopBridge();
                  if (bridge) void bridge.openWindow("hunt", f, "persist:hunt").catch(() => toast.error("Não foi possível carregar o Hunt."));
                  else openExternal(f);
                }}
              >
                {f}
                <ExternalLink size={13} />
              </button>
              <button
                className="icon-button"
                aria-label={`Remover favorito ${f}`}
                onClick={() =>
                  s.configure({ huntFavorites: s.settings.huntFavorites.filter((v) => v !== f) })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        ) : (
          <p className="favorite-empty">
            Nenhum favorito ainda. Use a estrela ao lado do endereço para salvar.
          </p>
        )}
      </Panel>
    </>
  );
}
