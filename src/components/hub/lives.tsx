import { useState, useMemo } from "react";
import { useRouterState } from "@tanstack/react-router";
import {
  Radio,
  Plus,
  Star,
  ExternalLink,
  Play,
  VolumeX,
  X,
  Pencil,
  Trash2,
  Gift,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useHub } from "@/stores/hub";
import { parseChannel, openFavorites, type Channel } from "@/services/domain";
import { desktopBridge, openExternal } from "@/adapters/desktop";
import { PageTitle, Panel, Choice, Modal, Field, Empty, DemoBadge } from "./shared";
function official(c: Channel) {
  return `https://${c.platform === "Twitch" ? "www.twitch.tv" : "kick.com"}/${c.slug}`;
}
export function Lives() {
  const s = useHub();
  const [filter, setFilter] = useState("all");
  const [alwaysOnTop, setAlwaysOnTop] = useState(false);
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<Channel | null>(null);
  const [raw, setRaw] = useState("");
  const [remove, setRemove] = useState<string | null>(null);
  const channels = s.channels.filter(
    (c) =>
      (filter === "all" || filter === c.platform || (filter === "favorites" && c.favorite)) &&
      c.name.toLowerCase().includes(search.toLowerCase()),
  );
  const open = (c: Channel) => {
    if (!c.open && s.channels.filter((v) => v.open).length >= s.settings.liveLimit) {
      toast.error("Limite de transmissões abertas atingido. Ajuste em Configurações.");
      return;
    }
    s.update({ channels: s.channels.map((v) => (v.id === c.id ? { ...v, open: !v.open } : v)) });
  };
  return (
    <>
      <PageTitle
        eyebrow="CONECTE-SE À SUA COMUNIDADE"
        title="Central de lives"
        description="Twitch e Kick lado a lado. Sem perder nenhum momento."
      >
        <button
          className="btn"
          onClick={() => {
            setRaw("");
            setEdit({
              id: crypto.randomUUID(),
              name: "",
              slug: "",
              platform: "Twitch",
              favorite: false,
              category: "PokeIdle",
              points: 0,
              open: false,
              muted: true,
              demo: false,
            });
          }}
        >
          <Plus size={15} />
          Adicionar canal
        </button>
      </PageTitle>
      <div className="module-toolbar">
        <div className="segmented">
          {[
            { value: "all", label: "Todos" },
            { value: "Twitch", label: "Twitch" },
            { value: "Kick", label: "Kick" },
            { value: "favorites", label: "Favoritos" },
          ].map((v) => (
            <button
              key={v.value}
              className={filter === v.value ? "selected" : ""}
              onClick={() => setFilter(v.value)}
            >
              {v.label}
            </button>
          ))}
        </div>
        <input
          className="search"
          aria-label="Buscar canal"
          placeholder="Buscar canal…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Choice
          label="Layout das lives"
          value={s.settings.layout}
          onChange={(v) => s.configure({ layout: v })}
          options={[
            { value: "auto", label: "Layout automático" },
            ...["1", "2", "4", "6", "8"].map((v) => ({
              value: v,
              label: `${v} ${v === "1" ? "transmissão" : "transmissões"}`,
            })),
            { value: "main", label: "Principal ampliada" },
          ]}
        />
      </div>
      <div className="button-row live-actions">
        {desktopBridge()?.showGroup && <>
          <button className="btn secondary" onClick={() => void desktopBridge()?.showGroup?.("lives").catch(() => toast.info("Abra uma transmissão real primeiro."))}>Mostrar janela de lives</button>
          <button className="btn secondary" onClick={async () => {
            try { await desktopBridge()?.setAlwaysOnTop("lives", !alwaysOnTop); setAlwaysOnTop(!alwaysOnTop); }
            catch { toast.info("Abra uma transmissão real primeiro."); }
          }}>{alwaysOnTop ? "Desafixar janela" : "Manter no topo"}</button>
        </>}
        <button
          className="btn secondary"
          onClick={() => {
            s.update({ channels: openFavorites(s.channels, s.settings.liveLimit) });
            toast.success("Favoritos abertos dentro do limite configurado");
          }}
        >
          <Star size={14} />
          Abrir favoritos
        </button>
        <button
          className="btn secondary"
          onClick={() => {
            s.update({ channels: s.channels.map((c) => ({ ...c, open: false })) });
            toast.success("Transmissões fechadas");
          }}
        >
          <X size={14} />
          Fechar todas
        </button>
        <span className="muted">Áudio, qualidade e chat: controles do player oficial.</span>
      </div>
      {channels.length ? (
        <div className="channel-grid">
          {channels.map((c) => (
            <section className={`panel channel-card ${c.platform.toLowerCase()}`} key={c.id}>
              <div className="channel-card-top">
                <span className={`channel-avatar ${c.platform.toLowerCase()}`}>
                  {c.name.slice(0, 1)}
                </span>
                <div>
                  <h3>{c.name}</h3>
                  <span>
                    {c.platform} · {c.category}
                  </span>
                </div>
                <button
                  className={`icon-button ${c.favorite ? "text-primary" : ""}`}
                  aria-label={`Favoritar ${c.name}`}
                  onClick={() =>
                    s.update({
                      channels: s.channels.map((v) =>
                        v.id === c.id ? { ...v, favorite: !v.favorite } : v,
                      ),
                    })
                  }
                >
                  <Star size={16} fill={c.favorite ? "currentColor" : "none"} />
                </button>
              </div>
              <div className="channel-status">
                <span className={`status-dot ${c.open ? "online" : ""}`} />
                {c.demo ? "Canal demonstrativo" : "Status online não verificado"}
                {c.demo && <DemoBadge />}
              </div>
              <div className="channel-points">
                <Gift size={14} />
                <span>
                  {c.points.toLocaleString("pt-BR")} pontos <small>Registro manual</small>
                </span>
              </div>
              <div className="browser-controls">
                <button className="btn secondary" onClick={() => open(c)}>
                  <Play size={13} />
                  {c.open ? "Fechar" : "Abrir player"}
                </button>
                <button
                  className="icon-button"
                  aria-label={`Página oficial de ${c.name}`}
                  onClick={() => openExternal(official(c))}
                >
                  <ExternalLink size={15} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Editar canal ${c.name}`}
                  onClick={() => {
                    setRaw(c.slug);
                    setEdit(c);
                  }}
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Excluir canal ${c.name}`}
                  onClick={() => setRemove(c.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              {c.open && c.demo && (
                <div className="demo-player">
                  <Radio size={28} />
                  <strong>Transmissão demonstrativa</strong>
                  <p>Este exemplo não reproduz uma live real.</p>
                  <button
                    className="text-link"
                    onClick={() => {
                      setRaw(c.slug);
                      setEdit({ ...c, demo: false, open: false });
                    }}
                  >
                    Configurar um canal real
                    <ExternalLink size={12} />
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <Empty
          title="Nenhum canal encontrado"
          body="Adicione um canal da Twitch ou Kick para começar."
        />
      )}
      <div className="info-banner">
        <Radio size={17} />
        <span>
          {desktopBridge() ? "As páginas oficiais abrem na janela nativa de lives e permanecem abertas ao navegar." : "Os players reais permanecem montados abaixo ao navegar."} Não garantimos pontos ou recompensas; use os controles oficiais.
        </span>
      </div>
      <Modal
        title={
          edit && s.channels.some((c) => c.id === edit.id) ? "Editar canal" : "Adicionar canal"
        }
        open={!!edit}
        onClose={() => setEdit(null)}
      >
        {edit && (
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              try {
                const parsed = parseChannel(raw, edit.platform);
                if (
                  s.channels.some(
                    (c) =>
                      c.id !== edit.id && c.slug === parsed.slug && c.platform === parsed.platform,
                  )
                ) {
                  toast.error("Este canal já está cadastrado");
                  return;
                }
                s.update({
                  channels: [
                    ...s.channels.filter((c) => c.id !== edit.id),
                    { ...edit, ...parsed, name: edit.name.trim() || parsed.slug },
                  ],
                });
                toast.success("Canal salvo");
                setEdit(null);
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Canal inválido");
              }
            }}
          >
            <Field label="URL ou nome do canal">
              <input
                required
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                placeholder="https://www.twitch.tv/canal"
              />
            </Field>
            <Field label="Nome personalizado">
              <input
                maxLength={60}
                value={edit.name}
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              />
            </Field>
            <Field label="Plataforma">
              <Choice
                label="Plataforma"
                value={edit.platform}
                onChange={(v) => setEdit({ ...edit, platform: v === "Kick" ? "Kick" : "Twitch" })}
                options={[
                  { value: "Twitch", label: "Twitch" },
                  { value: "Kick", label: "Kick" },
                ]}
              />
            </Field>
            <Field label="Categoria">
              <input
                maxLength={60}
                value={edit.category}
                onChange={(e) => setEdit({ ...edit, category: e.target.value })}
              />
            </Field>
            <Field label="Pontos disponíveis (manual)">
              <input
                min={0}
                type="number"
                value={edit.points}
                onChange={(e) => setEdit({ ...edit, points: Number(e.target.value) })}
              />
            </Field>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={edit.favorite}
                onChange={(e) => setEdit({ ...edit, favorite: e.target.checked })}
              />
              Canal favorito
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={edit.demo}
                onChange={(e) => setEdit({ ...edit, demo: e.target.checked })}
              />
              Canal demonstrativo (sem player real)
            </label>
            <button className="btn" type="submit">
              Salvar canal
            </button>
          </form>
        )}
      </Modal>
      <Modal title="Excluir canal?" open={!!remove} onClose={() => setRemove(null)}>
        <p>O canal e o registro manual de pontos serão removidos.</p>
        <button
          className="btn destructive"
          onClick={() => {
            s.update({ channels: s.channels.filter((c) => c.id !== remove) });
            setRemove(null);
          }}
        >
          Confirmar exclusão
        </button>
      </Modal>
    </>
  );
}
function OfficialPlayer({ channel }: { channel: Channel }) {
  const [revision, setRevision] = useState(0);
  const s = useHub();
  const src = useMemo(
    () =>
      channel.platform === "Twitch"
        ? `https://player.twitch.tv/?channel=${encodeURIComponent(channel.slug)}&parent=${encodeURIComponent(window.location.hostname)}&muted=true&autoplay=false`
        : `https://player.kick.com/${encodeURIComponent(channel.slug)}?autoplay=false&muted=true`,
    [channel.slug, channel.platform],
  );
  return (
    <section className="panel official-player">
      <div className="browser-heading">
        <Radio size={15} />
        <strong>{channel.name}</strong>
        <span>{channel.platform}</span>
        <button
          className="icon-button"
          aria-label={`Atualizar player ${channel.name}`}
          onClick={() => setRevision((v) => v + 1)}
        >
          <RefreshCw size={14} />
        </button>
        <button
          className="icon-button"
          aria-label={`Fechar player ${channel.name}`}
          onClick={() =>
            s.update({
              channels: s.channels.map((c) => (c.id === channel.id ? { ...c, open: false } : c)),
            })
          }
        >
          <X size={15} />
        </button>
      </div>
      <iframe
        key={revision}
        src={src}
        title={`Player oficial de ${channel.name}`}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
      <div className="panel-note">
        Se o player estiver bloqueado,{" "}
        <button className="text-link" onClick={() => openExternal(official(channel))}>
          abra a página oficial
          <ExternalLink size={12} />
        </button>
      </div>
    </section>
  );
}
export function PersistentPlayers() {
  const s = useHub();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const open = s.channels.filter((c) => c.open && !c.demo);
  if (!s.ready || !open.length || desktopBridge()) return null;
  return (
    <div
      className={`persistent-players ${path === "/lives" ? "" : "outside-lives"} layout-${s.settings.layout}`}
    >
      <div className="persistent-heading">
        <Radio size={16} />
        <h2>Transmissões abertas</h2>
        <span>Visíveis e preservadas ao navegar</span>
      </div>
      <div className="official-grid">
        {open.map((c) => (
          <OfficialPlayer key={c.id} channel={c} />
        ))}
      </div>
    </div>
  );
}
