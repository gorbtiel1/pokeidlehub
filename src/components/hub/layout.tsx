import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  Radio,
  Compass,
  Zap,
  Settings,
  RefreshCw,
  Volume2,
  VolumeX,
  Bell,
  Maximize,
  ChevronRight,
  Monitor,
  ShieldCheck,
  CheckCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { useHub } from "@/stores/hub";
import { desktopBridge } from "@/adapters/desktop";
import { Modal } from "./shared";
const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/contas", label: "Contas", icon: Users },
  { to: "/lives", label: "Lives", icon: Radio },
  { to: "/hunt", label: "Hunt", icon: Compass },
  { to: "/boosts", label: "Boosts", icon: Zap },
  { to: "/configuracoes", label: "Configurações", icon: Settings },
] as const;
export function HubLayout({ children }: { children: ReactNode }) {
  const s = useHub();
  const [notifications, setNotifications] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    s.initialize();
    const timer = setInterval(() => useHub.getState().tick(), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("light", s.settings.theme === "light");
    document.documentElement.style.setProperty("--primary", s.settings.accent);
    document.documentElement.style.setProperty("--app-font-size", `${s.settings.fontSize}px`);
  }, [s.settings]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (
        !s.settings.shortcuts ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      const map: Record<string, "/contas" | "/lives" | "/hunt" | "/boosts"> = {
        "1": "/contas",
        "2": "/contas",
        "3": "/contas",
        "4": "/contas",
        l: "/lives",
        h: "/hunt",
        b: "/boosts",
      };
      const to = map[e.key.toLowerCase()];
      if (e.ctrlKey && to) {
        e.preventDefault();
        navigate({ to });
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [s.settings.shortcuts, navigate]);
  const unread = s.notices.filter((n) => !n.read).length;
  return (
    <div
      className={`hub ${s.settings.compact ? "compact" : ""}`}
      style={{ zoom: s.settings.zoom / 100 }}
    >
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="pokeball" />
          <span>
            PokeIdle<span className="brand-hub"> Hub</span>
            <small>CENTRAL DE GERENCIAMENTO</small>
          </span>
        </Link>
        <nav>
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              activeProps={{ className: "active" }}
            >
              <n.icon size={16} />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="top-tools">
          <span className="system-status">
            <i /> Sistema pronto
          </span>
          <button
            className="icon-button"
            aria-label="Atualizar indicadores"
            title="Atualizar indicadores"
            onClick={() => {
              s.tick();
              toast.success("Indicadores atualizados");
            }}
          >
            <RefreshCw size={16} />
          </button>
          <button
            className="icon-button"
            aria-label="Alternar áudio geral"
            title="Alternar áudio geral"
            onClick={() => {
              if (s.channels.some((c) => c.open && !c.demo)) {
                toast.info(
                  "Use o controle de áudio de cada player oficial. O áudio geral não controla os players incorporados.",
                );
                return;
              }
              const muted = !s.settings.muted;
              s.configure({ muted });
              s.update({ channels: s.channels.map((c) => ({ ...c, muted })) });
              toast.success(muted ? "Áudio geral silenciado" : "Áudio geral habilitado");
            }}
          >
            {s.settings.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <button
            className="icon-button notification-button"
            aria-label="Notificações"
            onClick={() => setNotifications(true)}
          >
            <Bell size={17} />
            {unread > 0 && <i />}
          </button>
          <button
            className="icon-button"
            aria-label="Tela cheia"
            onClick={() => {
              (document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
              ).catch(() => toast.error("Tela cheia não disponível neste navegador"));
            }}
          >
            <Maximize size={17} />
          </button>
        </div>
      </header>
      <div className="account-strip">
        <div className="strip-label">
          <Users size={14} /> SUAS CONTAS
        </div>
        {s.accounts.map((a) => (
          <Link to="/contas" key={a.id} className="account-pill">
            <span className="account-number" style={{ color: a.color }}>
              0{a.id}
            </span>
            <strong>{a.name}</strong>
            <span className={`status-dot ${a.open ? "online" : ""}`} />
            <span>{a.open ? (a.demo ? "Sessão demo" : "Configurada") : "Fechada"}</span>
            <span className="pill-pokemon">{a.pokemon && `${a.pokemon} · Nv. ${a.level}`}</span>
            {s.boosts.some(
              (b) => b.accountId === a.id && b.status === "active" && b.expiresAt > s.now,
            ) && <Zap size={12} className="text-primary" />}
          </Link>
        ))}
        <span className="local-tag">
          <ShieldCheck size={13} /> Dados locais
        </span>
      </div>
      <main>{!s.ready ? <div className="loading">Preparando sua central…</div> : children}</main>
      <footer>
        <span>
          <Monitor size={13} />
          {desktopBridge()
            ? "Aplicativo desktop"
            : "Modo de demonstração — integração desktop pendente."}
        </span>
        <div>
          <span className="status-dot online" /> Armazenamento local{" "}
          <span className="footer-divider">|</span> PokeIdle Hub{" "}
          <span className="version">v1.0.0</span>
        </div>
      </footer>
      <Modal
        title="Central de notificações"
        open={notifications}
        onClose={() => setNotifications(false)}
      >
        <button className="btn secondary" onClick={s.markRead}>
          <CheckCheck size={15} />
          Marcar todas como lidas
        </button>
        <div className="notice-list">
          {s.notices.length ? (
            s.notices.map((n) => (
              <div className={`notice ${n.read ? "read" : ""}`} key={n.id}>
                <Zap size={18} />
                <div>
                  <strong>{n.title}</strong>
                  <p>{n.body}</p>
                  <small>{new Date(n.time).toLocaleTimeString("pt-BR")}</small>
                </div>
              </div>
            ))
          ) : (
            <p className="muted">Nenhuma notificação por enquanto.</p>
          )}
        </div>
      </Modal>
      <Toaster theme={s.settings.theme} position="bottom-right" />
    </div>
  );
}
