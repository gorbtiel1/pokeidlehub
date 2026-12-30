import { useEffect, useState } from "react";
import {
  Plus,
  Play,
  RefreshCw,
  ExternalLink,
  VolumeX,
  Trash2,
  Pencil,
  Monitor,
  LayoutGrid,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useHub } from "@/stores/hub";
import { accountSchema, type Account } from "@/services/domain";
import { desktopBridge, openAccount, openExternal, partitions } from "@/adapters/desktop";
import { PageTitle, Panel, Pokemon, Modal, Field, Empty, Choice, DemoBadge } from "./shared";
export function Accounts() {
  const s = useHub();
  const [edit, setEdit] = useState<Account | null>(null);
  const [layout, setLayout] = useState("2");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  useEffect(() => {
    const native = desktopBridge();
    if (native?.setLayout) void native.setLayout("accounts", layout === "1" ? "1" : layout === "2" ? "4" : "auto").catch(() => toast.error("Layout nativo indisponível."));
  }, [layout]);
  const open = async (a: Account) => {
    try {
      const real = !a.demo && await openAccount(a.id, a.url);
      if (!real && !a.demo) {
        toast.info(
          "Perfis isolados exigem o aplicativo desktop. Abrir no navegador compartilha os cookies.",
        );
        return;
      }
      s.update({
        accounts: useHub.getState().accounts.map((v) =>
          v.id === a.id ? { ...v, open: true, lastAccess: Date.now() } : v,
        ),
      });
      if (!real) toast.info("Sessão demonstrativa aberta; não há conexão com o jogo.");
    } catch {
      toast.error("Não foi possível abrir a conta.");
    }
  };
  return (
    <>
      <PageTitle
        eyebrow="QUATRO PERFIS. QUATRO JORNADAS."
        title="Gerenciamento de contas"
        description="Organize suas contas e mantenha cada jornada independente."
      >
        <button
          className="btn"
          disabled={s.accounts.length >= 4}
          onClick={() => {
            const id = [1, 2, 3, 4].find((id) => !s.accounts.some((a) => a.id === id)) ?? 1;
            setEdit({
              id,
              name: "",
              color: "#FFBE45",
              url: "https://pokeidle.com",
              pokemon: "",
              level: 0,
              open: false,
              lastAccess: 0,
              demo: !desktopBridge() && s.settings.demo,
            });
          }}
        >
          <Plus size={16} />
          Adicionar conta
        </button>
      </PageTitle>
      <div className="info-banner">
        <ShieldCheck size={17} />
        <span>
          <strong>Isolamento real no desktop.</strong> No navegador, as contas não possuem cookies
          independentes. Não armazenamos suas credenciais.
        </span>
      </div>
      <div className="module-toolbar">
        <span>{s.accounts.length} de 4 contas cadastradas</span>
        <Choice
          label="Layout das contas"
          value={layout}
          onChange={setLayout}
          options={[
            { value: "1", label: "Uma conta" },
            { value: "2", label: "Mosaico 2 × 2" },
            { value: "3", label: "Três colunas" },
            { value: "main", label: "Conta principal" },
          ]}
        />
        {desktopBridge()?.showGroup && <button className="btn secondary" onClick={() => void desktopBridge()?.showGroup?.("accounts").catch(() => toast.info("Abra uma conta real primeiro."))}>Mostrar janela de contas</button>}
        <button className="btn secondary" onClick={() => s.accounts.forEach((a) => void open(a))}>
          <Play size={14} />
          Abrir todas
        </button>
      </div>
      {s.accounts.length ? (
        <div className={`account-workspace layout-${layout}`}>
          {s.accounts.map((a) => (
            <section
              className="account-browser panel"
              key={a.id}
              style={{ "--account-color": a.color } as React.CSSProperties}
            >
              <div className="browser-heading">
                <span className="account-number">0{a.id}</span>
                <strong>{a.name}</strong>
                {a.demo && <DemoBadge />}
                <span className={`status-dot ${a.open ? "online" : ""}`} />
                <button
                  className="icon-button"
                  aria-label={`Editar ${a.name}`}
                  onClick={() => setEdit(a)}
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Excluir ${a.name}`}
                  onClick={() => setDeleteId(a.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div className="account-browser-body">
                <Pokemon id={a.id} large />
                <h3>{a.pokemon || a.name}</h3>
                <p>
                  {a.pokemon
                    ? `Nível do treinador: ${a.level} · Informação manual`
                    : "Cadastre os dados do seu treinador"}
                </p>
                <span className="partition">{partitions.account(a.id)}</span>
                <div className="browser-empty">
                  <Monitor size={20} />
                  <span>
                    {a.demo
                      ? "Prévia demonstrativa do perfil"
                      : "Navegador independente disponível no desktop"}
                    <small>{desktopBridge() ? "A página real abre na janela nativa Contas." : "Nenhuma página do jogo é simulada aqui."}</small>
                  </span>
                </div>
              </div>
              <div className="browser-controls">
                <button
                  className="btn secondary"
                  onClick={async () => {
                    if (!a.open) {
                      await open(a);
                      return;
                    }
                    try {
                      await desktopBridge()?.closePage(`account-${a.id}`);
                      s.update({
                        accounts: s.accounts.map((v) =>
                          v.id === a.id ? { ...v, open: false } : v,
                        ),
                      });
                    } catch {
                      toast.error("Não foi possível de fechar a página no desktop.");
                    }
                  }}
                >
                  <Play size={13} />
                  {a.open ? "Fechar sessão" : "Abrir sessão"}
                </button>
                <button
                  className="icon-button"
                  aria-label={`Atualizar ${a.name}`}
                  onClick={() => {
                    const b = desktopBridge();
                    if (b) void b.reloadPage(`account-${a.id}`).catch(() => toast.error("Abra a conta primeiro."));
                    else toast.info("Atualização da página disponível no desktop.");
                  }}
                >
                  <RefreshCw size={15} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Silenciar ${a.name}`}
                  onClick={() => {
                    const b = desktopBridge();
                    if (b) void b.setMuted(`account-${a.id}`, true).catch(() => toast.error("Abra a conta primeiro."));
                    else toast.info("Controle de áudio da conta disponível no desktop.");
                  }}
                >
                  <VolumeX size={15} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Abrir site de ${a.name}`}
                  onClick={() => openExternal(a.url)}
                >
                  <ExternalLink size={15} />
                </button>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Empty
          title="Sua primeira jornada começa aqui"
          body="Cadastre até quatro perfis independentes."
        />
      )}
      <Modal
        title={
          edit && s.accounts.some((a) => a.id === edit.id) ? "Editar conta" : "Adicionar conta"
        }
        open={!!edit}
        onClose={() => setEdit(null)}
      >
        {edit && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const result = accountSchema.safeParse(edit);
              if (!result.success) {
                toast.error(result.error.issues[0]?.message ?? "Dados inválidos");
                return;
              }
              const previous = s.accounts.find((a) => a.id === edit.id);
              const saved = previous && (previous.demo !== result.data.demo || previous.url !== result.data.url) ? { ...result.data, open: false } : result.data;
              s.update({
                accounts: [...s.accounts.filter((a) => a.id !== edit.id), saved].sort(
                  (a, b) => a.id - b.id,
                ),
              });
              toast.success("Conta salva");
              setEdit(null);
            }}
            className="form-grid"
          >
            <Field label="Nome da conta">
              <input
                required
                maxLength={40}
                value={edit.name}
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              />
            </Field>
            <Field label="Cor de identificação">
              <input
                type="color"
                value={edit.color}
                onChange={(e) => setEdit({ ...edit, color: e.target.value })}
              />
            </Field>
            <Field label="URL do jogo">
              <input
                required
                type="url"
                value={edit.url}
                onChange={(e) => setEdit({ ...edit, url: e.target.value })}
              />
            </Field>
            <Field label="Pokémon ativo (manual)">
              <input
                value={edit.pokemon}
                onChange={(e) => setEdit({ ...edit, pokemon: e.target.value })}
              />
            </Field>
            <Field label="Nível do treinador">
              <input
                type="number"
                min={0}
                max={100000}
                value={edit.level}
                onChange={(e) => setEdit({ ...edit, level: Number(e.target.value) })}
              />
            </Field>
            <Field label="Tipo de perfil">
              <label><input type="checkbox" checked={edit.demo} onChange={(e) => setEdit({ ...edit, demo: e.target.checked, open: false })} /> Usar somente demonstração (desmarque para login real)</label>
            </Field>
            <p className="form-note">
              O login é feito exclusivamente no site original. Nenhuma senha é solicitada.
            </p>
            <button className="btn" type="submit">
              Salvar conta
            </button>
          </form>
        )}
      </Modal>
      <Modal title="Excluir conta?" open={deleteId !== null} onClose={() => setDeleteId(null)}>
        <p>
          A conta e seus boosts serão removidos desta central. Isso não exclui sua conta no jogo.
        </p>
        <button
          className="btn destructive"
          onClick={() => {
            s.update({
              accounts: s.accounts.filter((a) => a.id !== deleteId),
              boosts: s.boosts.filter((b) => b.accountId !== deleteId),
            });
            setDeleteId(null);
            toast.success("Conta removida");
          }}
        >
          Confirmar exclusão
        </button>
      </Modal>
    </>
  );
}
