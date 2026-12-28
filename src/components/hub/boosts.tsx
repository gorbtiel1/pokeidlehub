import { useState } from "react";
import { Plus, Zap, Clock, Pencil, Trash2, Check, Sparkles, History } from "lucide-react";
import { toast } from "sonner";
import { useHub } from "@/stores/hub";
import { boostSchema, boostState, remaining, duration, type Boost } from "@/services/domain";
import { PageTitle, Panel, Choice, Modal, Field, Empty, DemoBadge } from "./shared";
const types = ["Experiência", "Ouro", "Shiny", "Spawn", "Fragmentos", "Dano", "Outro"];
export function Boosts() {
  const s = useHub();
  const [edit, setEdit] = useState<Boost | null>(null);
  const [filter, setFilter] = useState("all");
  const [type, setType] = useState("all");
  const [history, setHistory] = useState(false);
  const [remove, setRemove] = useState<string | null>(null);
  const visible = s.boosts.filter(
    (b) =>
      (filter === "all" || String(b.accountId) === filter) &&
      (type === "all" || b.type === type) &&
      (history ? boostState(b, s.now) !== "active" : boostState(b, s.now) === "active"),
  );
  return (
    <>
      <PageTitle
        eyebrow="CADA SEGUNDO CONTA"
        title="Central de boosts"
        description="Acompanhe seus bônus e aproveite o melhor de cada sessão."
      >
        <button
          className="btn"
          disabled={!s.accounts.length}
          onClick={() =>
            setEdit({
              id: crypto.randomUUID(),
              name: "",
              type: "Experiência",
              accountId: s.accounts[0]?.id ?? 1,
              source: "Manual",
              multiplier: 2,
              startedAt: Date.now(),
              expiresAt: Date.now() + 3600000,
              status: "active",
              notes: "",
              demo: false,
            })
          }
        >
          <Plus size={15} />
          Adicionar boost
        </button>
      </PageTitle>
      <div className="mini-stats">
        <div>
          <Zap size={20} />
          <strong>{s.boosts.filter((b) => boostState(b, s.now) === "active").length}</strong>
          <span>Boosts ativos</span>
        </div>
        <div>
          <Clock size={20} />
          <strong>
            {
              s.boosts.filter(
                (b) => boostState(b, s.now) === "active" && remaining(b, s.now) < 300000,
              ).length
            }
          </strong>
          <span>Expiram em 5 minutos</span>
        </div>
        <div>
          <History size={20} />
          <strong>{s.boosts.filter((b) => boostState(b, s.now) !== "active").length}</strong>
          <span>No histórico</span>
        </div>
      </div>
      <div className="module-toolbar">
        <div className="segmented">
          <button className={!history ? "selected" : ""} onClick={() => setHistory(false)}>
            Em andamento
          </button>
          <button className={history ? "selected" : ""} onClick={() => setHistory(true)}>
            Histórico
          </button>
        </div>
        <Choice
          label="Filtrar por conta"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Todas as contas" },
            ...s.accounts.map((a) => ({ value: String(a.id), label: a.name })),
          ]}
        />
        <Choice
          label="Filtrar por tipo"
          value={type}
          onChange={setType}
          options={[
            { value: "all", label: "Todos os tipos" },
            ...types.map((t) => ({ value: t, label: t })),
          ]}
        />
      </div>
      {visible.length ? (
        <div className="boost-grid">
          {visible.map((b) => (
            <section
              className={`panel boost-full ${remaining(b, s.now) < 300000 && !history ? "expiring" : ""}`}
              key={b.id}
            >
              <div className="boost-full-top">
                <div className="boost-type-icon amber">
                  <Zap size={22} />
                </div>
                <span className="session-tag">
                  {boostState(b, s.now) === "active"
                    ? "Ativo"
                    : boostState(b, s.now) === "used"
                      ? "Utilizado"
                      : "Expirado"}
                </span>
                {b.demo && <DemoBadge />}
                <button
                  className="icon-button"
                  aria-label={`Editar ${b.name}`}
                  onClick={() => setEdit(b)}
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Excluir ${b.name}`}
                  onClick={() => setRemove(b.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <h3>{b.name}</h3>
              <p>
                Conta 0{b.accountId} ·{" "}
                {s.accounts.find((a) => a.id === b.accountId)?.name ?? "Não cadastrada"}
              </p>
              <div className="boost-full-value">
                <strong>{b.multiplier}×</strong>
                <span>
                  {b.type}
                  <small>Origem: {b.source}</small>
                </span>
              </div>
              <div className="boost-progress">
                <i
                  style={{
                    width: `${Math.min(100, (remaining(b, s.now) / (b.expiresAt - b.startedAt)) * 100)}%`,
                  }}
                />
              </div>
              <div className="boost-timer">
                <span>Tempo restante</span>
                <strong>
                  <Clock size={14} />
                  {duration(remaining(b, s.now))}
                </strong>
              </div>
              <p className="boost-notes">{b.notes || "Sem observações"}</p>
              {!history && (
                <div className="button-row">
                  <button
                    className="btn secondary"
                    onClick={() =>
                      s.update({
                        boosts: s.boosts.map((v) => (v.id === b.id ? { ...v, status: "used" } : v)),
                      })
                    }
                  >
                    <Check size={14} />
                    Utilizado
                  </button>
                  <button
                    className="btn ghost"
                    onClick={() =>
                      s.update({
                        boosts: s.boosts.map((v) =>
                          v.id === b.id ? { ...v, status: "expired" } : v,
                        ),
                      })
                    }
                  >
                    Marcar expirado
                  </button>
                </div>
              )}
            </section>
          ))}
        </div>
      ) : (
        <Empty
          title={history ? "Nenhum boost no histórico" : "Nenhum boost neste filtro"}
          body="Cadastre seus bônus manualmente para acompanhar a contagem regressiva."
        />
      )}
      <Modal
        title={edit && s.boosts.some((b) => b.id === edit.id) ? "Editar boost" : "Adicionar boost"}
        open={!!edit}
        onClose={() => setEdit(null)}
      >
        {edit && (
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = boostSchema.safeParse(edit);
              if (!parsed.success) {
                toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos");
                return;
              }
              s.update({ boosts: [...s.boosts.filter((b) => b.id !== edit.id), parsed.data] });
              setEdit(null);
              toast.success("Boost salvo");
            }}
          >
            <Field label="Nome do boost">
              <input
                required
                maxLength={60}
                value={edit.name}
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              />
            </Field>
            <Field label="Tipo">
              <Choice
                label="Tipo do boost"
                value={edit.type}
                onChange={(v) => setEdit({ ...edit, type: v })}
                options={types.map((t) => ({ value: t, label: t }))}
              />
            </Field>
            <Field label="Conta associada">
              <Choice
                label="Conta associada"
                value={String(edit.accountId)}
                onChange={(v) => setEdit({ ...edit, accountId: Number(v) })}
                options={s.accounts.map((a) => ({ value: String(a.id), label: a.name }))}
              />
            </Field>
            <Field label="Multiplicador">
              <input
                type="number"
                step="0.1"
                min="0.1"
                max={1000}
                required
                value={edit.multiplier}
                onChange={(e) => setEdit({ ...edit, multiplier: Number(e.target.value) })}
              />
            </Field>
            <Field label="Origem">
              <input
                maxLength={80}
                value={edit.source}
                onChange={(e) => setEdit({ ...edit, source: e.target.value })}
              />
            </Field>
            <Field label="Duração em minutos">
              <input
                type="number"
                min={1}
                max={525600}
                required
                value={Math.round((edit.expiresAt - edit.startedAt) / 60000)}
                onChange={(e) =>
                  setEdit({ ...edit, expiresAt: edit.startedAt + Number(e.target.value) * 60000 })
                }
              />
            </Field>
            <Field label="Ativação">
              <input
                type="datetime-local"
                required
                value={new Date(
                  edit.startedAt - new Date(edit.startedAt).getTimezoneOffset() * 60000,
                )
                  .toISOString()
                  .slice(0, 16)}
                onChange={(e) => {
                  const time = new Date(e.target.value).getTime();
                  if (Number.isFinite(time))
                    setEdit({
                      ...edit,
                      startedAt: time,
                      expiresAt: time + (edit.expiresAt - edit.startedAt),
                    });
                }}
              />
            </Field>
            <Field label="Observações">
              <textarea
                maxLength={500}
                value={edit.notes}
                onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
              />
            </Field>
            <button className="btn" type="submit">
              Salvar boost
            </button>
          </form>
        )}
      </Modal>
      <Modal title="Excluir boost?" open={!!remove} onClose={() => setRemove(null)}>
        <p>O registro será removido permanentemente, inclusive do histórico.</p>
        <button
          className="btn destructive"
          onClick={() => {
            s.update({ boosts: s.boosts.filter((b) => b.id !== remove) });
            setRemove(null);
          }}
        >
          Confirmar exclusão
        </button>
      </Modal>
    </>
  );
}
