import { useRef, useState } from "react";
import {
  Palette,
  Users,
  Radio,
  Monitor,
  Power,
  Database,
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  Keyboard,
  Bell,
} from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useHub } from "@/stores/hub";
import {
  dataSchema,
  downloadJson,
  exportData,
  defaults,
  type Settings as HubSettings,
} from "@/services/domain";
import { PageTitle, Panel, Choice, Modal, Field } from "./shared";
export function Settings() {
  const s = useHub();
  const input = useRef<HTMLInputElement>(null);
  const [reset, setReset] = useState<"defaults" | "clear" | "demo" | null>(null);
  const toggle = (
    key: "compact" | "restoreAccounts" | "restoreLives" | "shortcuts" | "notifications",
    label: string,
    sub: string,
  ) => (
    <div className="setting-row">
      <div>
        <strong>{label}</strong>
        <p>{sub}</p>
      </div>
      <Switch
        aria-label={label}
        checked={s.settings[key]}
        onCheckedChange={(v) => s.configure({ [key]: v })}
      />
    </div>
  );
  return (
    <>
      <PageTitle
        eyebrow="UMA CENTRAL DO SEU JEITO"
        title="Configurações"
        description="Personalize sua experiência e cuide dos seus dados."
      />
      <div className="settings-grid">
        <div>
          <Panel title="Aparência" action={<Palette size={17} />}>
            <div className="setting-row">
              <div>
                <strong>Tema da interface</strong>
                <p>Escolha o visual da sua central.</p>
              </div>
              <Choice
                label="Tema da interface"
                value={s.settings.theme}
                onChange={(v) => s.configure({ theme: v === "light" ? "light" : "dark" })}
                options={[
                  { value: "dark", label: "Escuro" },
                  { value: "light", label: "Claro" },
                ]}
              />
            </div>
            <div className="setting-row">
              <div>
                <strong>Cor de destaque</strong>
                <p>A sua identidade em cada detalhe.</p>
              </div>
              <input
                type="color"
                aria-label="Cor de destaque"
                value={s.settings.accent}
                onChange={(e) => s.configure({ accent: e.target.value })}
              />
            </div>
            <div className="setting-row">
              <div>
                <strong>Tamanho da fonte</strong>
                <p>Legibilidade para longas sessões.</p>
              </div>
              <Choice
                label="Tamanho da fonte"
                value={String(s.settings.fontSize)}
                onChange={(v) => s.configure({ fontSize: Number(v) })}
                options={[12, 13, 14, 16].map((v) => ({ value: String(v), label: `${v} px` }))}
              />
            </div>
            <div className="setting-row">
              <div>
                <strong>Zoom geral</strong>
                <p>Escala da interface.</p>
              </div>
              <Choice
                label="Zoom geral"
                value={String(s.settings.zoom)}
                onChange={(v) => s.configure({ zoom: Number(v) })}
                options={[75, 90, 100, 110, 125].map((v) => ({ value: String(v), label: `${v}%` }))}
              />
            </div>
            {toggle("compact", "Interface compacta", "Reduza o espaço entre os controles.")}
          </Panel>
          <Panel title="Inicialização e navegação" action={<Power size={17} />}>
            {toggle(
              "restoreAccounts",
              "Restaurar contas abertas",
              "Lembre os perfis que estavam abertos.",
            )}
            {toggle(
              "restoreLives",
              "Restaurar transmissões",
              "Reabra seus players na próxima sessão.",
            )}
            {toggle(
              "shortcuts",
              "Atalhos de teclado",
              "Ctrl + 1–4: Contas · Ctrl + L: Lives · Ctrl + H: Hunt · Ctrl + B: Boosts",
            )}
            <div className="setting-row disabled-setting">
              <div>
                <strong>Iniciar com o Windows e bandeja</strong>
                <p>Disponível após a integração desktop.</p>
              </div>
              <span className="desktop-badge">Desktop</span>
            </div>
          </Panel>
          <Panel title="Notificações" action={<Bell size={17} />}>
            {toggle(
              "notifications",
              "Alertas de boosts",
              "Notifique quando um boost estiver próximo de expirar.",
            )}
            <div className="setting-row">
              <div>
                <strong>Antecedência do alerta</strong>
                <p>Tempo restante para avisar.</p>
              </div>
              <Choice
                label="Antecedência do alerta"
                value={String(s.settings.warningMinutes)}
                onChange={(v) => s.configure({ warningMinutes: Number(v) })}
                options={[1, 5, 10, 15, 30].map((v) => ({ value: String(v), label: `${v} min` }))}
              />
            </div>
          </Panel>
        </div>
        <div>
          <Panel title="Lives e desempenho" action={<Radio size={17} />}>
            <div className="setting-row">
              <div>
                <strong>Limite de players abertos</strong>
                <p>O limite é configurável, não limita o cadastro.</p>
              </div>
              <input
                className="number-setting"
                type="number"
                min={1}
                max={100}
                aria-label="Limite de players abertos"
                value={s.settings.liveLimit}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (n >= 1 && n <= 100) s.configure({ liveLimit: n });
                }}
              />
            </div>
            <div className="setting-row">
              <div>
                <strong>Layout padrão</strong>
                <p>Organização das transmissões.</p>
              </div>
              <Choice
                label="Layout padrão"
                value={s.settings.layout}
                onChange={(v) => s.configure({ layout: v })}
                options={[
                  { value: "auto", label: "Automático" },
                  { value: "1", label: "Uma transmissão" },
                  { value: "2", label: "Duas lado a lado" },
                  { value: "4", label: "Mosaico 2 × 2" },
                  { value: "6", label: "Seis transmissões" },
                  { value: "8", label: "Oito transmissões" },
                  { value: "main", label: "Principal ampliada" },
                ]}
              />
            </div>
            <p className="setting-note">
              Ajuste volume e qualidade diretamente nos players oficiais. Disponibilidade depende da
              transmissão.
            </p>
            {[
              "Memória RAM e CPU",
              "Aceleração por hardware",
              "Janela sempre no topo",
              "Múltiplos monitores",
            ].map((v) => (
              <div className="setting-row disabled-setting" key={v}>
                <strong>{v}</strong>
                <span className="desktop-badge">Desktop</span>
              </div>
            ))}
          </Panel>
          <Panel title="Dados e privacidade" action={<Database size={17} />}>
            <p className="setting-note">
              Configurações salvas apenas neste navegador. Exportações não contêm senhas, cookies ou
              tokens.
            </p>
            <div className="data-buttons">
              <button
                className="btn secondary"
                onClick={() => downloadJson(exportData(s), "pokeidle-hub-configuracoes.json")}
              >
                <Download size={15} />
                Exportar configurações
              </button>
              <button className="btn secondary" onClick={() => input.current?.click()}>
                <Upload size={15} />
                Importar configurações
              </button>
              <button
                className="btn secondary"
                onClick={() => downloadJson(s.channels, "pokeidle-hub-canais.json")}
              >
                <Download size={15} />
                Exportar canais
              </button>
              <button
                className="btn secondary"
                onClick={() => downloadJson(s.boosts, "pokeidle-hub-boosts.json")}
              >
                <Download size={15} />
                Exportar boosts
              </button>
              <button className="btn secondary" onClick={() => setReset("defaults")}>
                <RotateCcw size={15} />
                Restaurar preferências
              </button>
              <button className="btn danger-outline" onClick={() => setReset("clear")}>
                Limpar dados locais
              </button>
            </div>
            <input
              className="sr-only"
              type="file"
              accept="application/json,.json"
              aria-label="Arquivo de configurações"
              ref={input}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  if (file.size > 5000000) throw new Error("Arquivo muito grande");
                  const parsed = dataSchema.parse(JSON.parse(await file.text()));
                  s.update(parsed);
                  toast.success("Configurações importadas");
                } catch {
                  toast.error(
                    "Arquivo inválido. Importe uma exportação completa do PokeIdle Hub (até 5 MB).",
                  );
                }
                e.target.value = "";
              }}
            />
          </Panel>
          <Panel title="Modo de demonstração" action={<Monitor size={17} />}>
            <div className="setting-row">
              <div>
                <strong>Exemplos para explorar</strong>
                <p>Contas, canais e boosts fictícios são identificados com DEMO.</p>
              </div>
              <span className="demo-badge">{s.settings.demo ? "ATIVO" : "DESATIVADO"}</span>
            </div>
            <button className="btn secondary" onClick={() => setReset("demo")}>
              Restaurar dados demonstrativos
            </button>
            <p className="setting-note">
              Adicionar dados reais não conecta o Hub ao jogo. Perfis isolados e janelas nativas
              dependem da integração desktop.
            </p>
          </Panel>
        </div>
      </div>
      <Modal
        title={
          reset === "clear"
            ? "Limpar todos os dados?"
            : reset === "demo"
              ? "Restaurar demonstração?"
              : "Restaurar preferências?"
        }
        open={reset !== null}
        onClose={() => setReset(null)}
      >
        <p>
          {reset === "defaults"
            ? "As contas, canais e boosts serão preservados."
            : "Isso substituirá os registros atuais neste dispositivo. Exporte uma cópia antes de continuar."}
        </p>
        <button
          className="btn"
          onClick={() => {
            if (reset === "defaults")
              s.configure({
                ...defaults,
                demo: s.settings.demo,
                huntUrl: s.settings.huntUrl,
                huntFavorites: s.settings.huntFavorites,
              });
            else s.reset(reset === "demo");
            setReset(null);
            toast.success("Dados atualizados");
          }}
        >
          Confirmar
        </button>
      </Modal>
    </>
  );
}
