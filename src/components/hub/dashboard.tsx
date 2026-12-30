import { Link } from "@tanstack/react-router";
import {
  Users,
  Radio,
  Zap,
  Clock,
  ArrowUpRight,
  Play,
  RotateCcw,
  Compass,
  Settings,
  ChevronRight,
  ExternalLink,
  Activity,
  Monitor,
  ArrowRight,
  ShieldCheck,
  Flame,
  Coins,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { desktopBridge, openAccount } from "@/adapters/desktop";
import { useHub } from "@/stores/hub";
import { duration, remaining, boostState, canOpenAccount } from "@/services/domain";
import { PageTitle, Panel, SectionLink, Pokemon, DemoBadge } from "./shared";
export function Dashboard() {
  const s = useHub();
  const active = s.boosts.filter((b) => boostState(b, s.now) === "active");
  const open = s.accounts.filter((a) => a.open).length;
  const streams = s.channels.filter((c) => c.open);
  return (
    <>
      <PageTitle
        eyebrow="SUA CENTRAL, SOB CONTROLE"
        title="Dashboard"
        description="Todas as suas jornadas. Um só lugar."
      >
        <span className="date-label">
          <Clock size={14} />
          {new Date(s.now).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}
        </span>
        <button
          className="btn"
          onClick={async () => {
            const desktop = !!desktopBridge();
            try {
              if (desktop) await Promise.all(s.accounts.filter((a) => !a.demo).map((a) => openAccount(a.id, a.url)));
              s.update({
                accounts: s.accounts.map((a) =>
                  canOpenAccount(a, desktop) ? { ...a, open: true, lastAccess: s.now } : a,
                ),
              });
              toast.info(
                desktop
                  ? "Páginas abertas no desktop."
                  : "Apenas sessões demonstrativas abertas. Contas reais exigem o desktop.",
              );
            } catch {
              toast.error("Não foi possível abrir as páginas no desktop.");
            }
          }}
        >
          <Play size={15} fill="currentColor" />
          Abrir todas as contas
        </button>
      </PageTitle>
      <div className="stats-grid">
        {[
          {
            icon: Users,
            label: "Contas abertas",
            value: `${open}`,
            total: "/ 4",
            caption: "Perfis independentes",
            color: "amber",
            trend: desktopBridge() ? "Sessões locais e demonstração" : "Sessões demonstrativas",
          },
          {
            icon: Radio,
            label: "Transmissões abertas",
            value: `${streams.length}`,
            total: "canais",
            caption: `${streams.filter((c) => c.platform === "Twitch").length} Twitch · ${streams.filter((c) => c.platform === "Kick").length} Kick`,
            color: "purple",
            trend: "Central de lives",
          },
          {
            icon: Zap,
            label: "Boosts ativos",
            value: `${active.length}`,
            total: "boosts",
            caption: active.length
              ? `${active.filter((b) => remaining(b, s.now) <= s.settings.warningMinutes * 60000).length} próximo de expirar`
              : "Nenhum boost ativo",
            color: "green",
            trend: "Acompanhamento manual",
          },
          {
            icon: Clock,
            label: "Tempo de atividade",
            value: duration(s.now - s.started).slice(0, 5),
            total: "h:min",
            caption: "Desde a abertura da central",
            color: "blue",
            trend: "Tudo pronto para jogar",
          },
        ].map((v) => (
          <div className="stat-card" key={v.label}>
            <div className="stat-top">
              <span>{v.label}</span>
              <div className={`stat-icon ${v.color}`}>
                <v.icon size={18} />
              </div>
            </div>
            <div className="stat-value">
              {v.value}
              <small>{v.total}</small>
            </div>
            <p>{v.caption}</p>
            <div className="stat-bottom">
              <span className={`status-dot ${v.color === "green" ? "online" : ""}`} />
              {v.trend}
            </div>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-main">
          <Panel
            title="Suas contas"
            subtitle="Quatro jornadas, infinitas possibilidades."
            action={<SectionLink to="/contas" label="Gerenciar contas" />}
          >
            <div className="accounts-grid">
              {s.accounts.map((a) => (
                <div
                  className="account-card"
                  key={a.id}
                  style={{ "--account-color": a.color } as React.CSSProperties}
                >
                  <div className="account-card-top">
                    <span className="account-tag">CONTA 0{a.id}</span>
                    <span className="session-tag">
                      <i className={`status-dot ${a.open ? "online" : ""}`} />
                      {a.open ? "Aberta" : "Fechada"}
                    </span>
                  </div>
                  <div className="account-identity">
                    <Pokemon id={a.id} />
                    <div>
                      <h3>{a.name}</h3>
                      <span>Treinador · Nível {a.level || "—"}</span>
                    </div>
                  </div>
                  <div className="pokemon-detail">
                    <span>Pokémon ativo</span>
                    <strong>
                      {a.pokemon || "Não informado"}
                      <DemoBadge />
                    </strong>
                  </div>
                  <div className="account-card-bottom">
                    <span>
                      {active.some((b) => b.accountId === a.id) ? (
                        <>
                          <Zap size={12} /> Boost ativo
                        </>
                      ) : (
                        <>Sem boost ativo</>
                      )}
                    </span>
                    <Link to="/contas" aria-label={`Acessar conta ${a.id}`}>
                      <ArrowUpRight size={17} />
                    </Link>
                  </div>
                </div>
              ))}
              {!s.accounts.length && (
                <div className="empty-inline">
                  Nenhuma conta cadastrada. <Link to="/contas">Adicionar conta</Link>
                </div>
              )}
            </div>
          </Panel>
          <Panel
            title="Central de lives"
            subtitle="Sua comunidade sempre por perto."
            action={<SectionLink to="/lives" label="Ver todos os canais" />}
          >
            <div className="live-preview-grid">
              {s.channels.slice(0, 3).map((c, i) => (
                <Link to="/lives" className={`live-preview ${c.platform.toLowerCase()}`} key={c.id}>
                  <div className="preview-art">
                    <div className="pixel-landscape">
                      <span className="pixel-tree tree-a" />
                      <span className="pixel-tree tree-b" />
                      <span className="pixel-water" />
                      <span className="pixel-player">{["🔥", "🌿", "⚡"][i]}</span>
                    </div>
                    <span className="preview-label">CENÁRIO DEMONSTRATIVO</span>
                    <span className="platform-badge">
                      {c.platform === "Twitch" ? (
                        <Radio size={11} />
                      ) : (
                        <span className="kick-symbol">K</span>
                      )}
                      {c.platform}
                    </span>
                    <span className="preview-play">
                      <Play size={16} fill="currentColor" />
                    </span>
                  </div>
                  <div className="live-info">
                    <span className={`channel-avatar ${c.platform.toLowerCase()}`}>
                      {c.name.slice(0, 1)}
                    </span>
                    <div>
                      <strong>{c.name}</strong>
                      <p>
                        {c.category} <span>· Exemplo</span>
                      </p>
                    </div>
                    <ArrowUpRight size={14} />
                  </div>
                </Link>
              ))}
            </div>
            <div className="panel-note">
              <ShieldCheck size={13} /> Status e recompensas dependem exclusivamente das plataformas
              oficiais.
            </div>
          </Panel>
          <Panel title="Atalhos rápidos" subtitle="Menos cliques. Mais jogo.">
            <div className="quick-grid">
              {[
                {
                  to: "/contas",
                  icon: RotateCcw,
                  title: "Restaurar sessões",
                  sub: "Volte de onde parou",
                },
                {
                  to: "/hunt",
                  icon: Compass,
                  title: "Calculadora de hunt",
                  sub: "Encontre sua próxima rota",
                },
                {
                  to: "/boosts",
                  icon: Zap,
                  title: "Central de boosts",
                  sub: "Aproveite cada segundo",
                },
                {
                  to: "/configuracoes",
                  icon: Settings,
                  title: "Configurações",
                  sub: "Do seu jeito",
                },
              ].map((q) => (
                <Link
                  to={q.to as "/contas" | "/hunt" | "/boosts" | "/configuracoes"}
                  className="quick-link"
                  key={q.title}
                >
                  <q.icon size={19} />
                  <div>
                    <strong>{q.title}</strong>
                    <span>{q.sub}</span>
                  </div>
                  <ChevronRight size={14} />
                </Link>
              ))}
            </div>
          </Panel>
        </div>
        <aside>
          <Panel
            title="Boosts em andamento"
            action={<span className="count-badge">{active.length}</span>}
          >
            <div className="boost-preview-list">
              {active
                .sort((a, b) => a.expiresAt - b.expiresAt)
                .map((b) => (
                  <div
                    className={`boost-preview ${remaining(b, s.now) < 300000 ? "expiring" : ""}`}
                    key={b.id}
                  >
                    <div className="boost-preview-title">
                      <div
                        className={`boost-type-icon ${b.type === "Shiny" ? "purple" : b.type === "Ouro" ? "amber" : "blue"}`}
                      >
                        {b.type === "Shiny" ? (
                          <Sparkles size={16} />
                        ) : b.type === "Ouro" ? (
                          <Coins size={16} />
                        ) : (
                          <Zap size={16} />
                        )}
                      </div>
                      <div>
                        <strong>{b.name}</strong>
                        <span>
                          Conta 0{b.accountId} ·{" "}
                          {s.accounts.find((a) => a.id === b.accountId)?.name ?? "—"}
                        </span>
                      </div>
                      <b>{b.multiplier}×</b>
                    </div>
                    <div className="boost-progress">
                      <i
                        style={{
                          width: `${Math.min(100, (remaining(b, s.now) / (b.expiresAt - b.startedAt)) * 100)}%`,
                        }}
                      />
                    </div>
                    <div className="boost-timer">
                      <span>
                        {remaining(b, s.now) < 300000 ? "Expira em breve" : "Tempo restante"}
                      </span>
                      <strong>
                        <Clock size={12} />
                        {duration(remaining(b, s.now))}
                      </strong>
                    </div>
                  </div>
                ))}
            </div>
            <Link to="/boosts" className="panel-bottom-link">
              Gerenciar boosts
              <ArrowRight size={14} />
            </Link>
          </Panel>
          <Panel title="Visão do sistema" action={<Activity size={15} className="muted" />}>
            <div className="system-item">
              <span>
                <Monitor size={14} /> Ambiente
              </span>
              <strong>Navegador</strong>
            </div>
            <div className="system-item">
              <span>Memória RAM</span>
              <strong className="muted">Indisponível</strong>
            </div>
            <div className="system-item">
              <span>Uso de CPU</span>
              <strong className="muted">Indisponível</strong>
            </div>
            <div className="system-item">
              <span>Armazenamento</span>
              <strong className="success">Local</strong>
            </div>
            <div className="system-note">
              <span className="status-dot online" />
              Seus dados ficam neste dispositivo.
            </div>
          </Panel>
          <div className="desktop-promo">
            <div className="promo-icon">
              <Monitor size={21} />
              <span>DESKTOP READY</span>
            </div>
            <h3>Sua próxima evolução.</h3>
            <p>Perfis isolados, janelas independentes e suas sessões sempre à mão.</p>
            <Link to="/configuracoes">
              Conhecer a integração
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </aside>
      </div>
    </>
  );
}
