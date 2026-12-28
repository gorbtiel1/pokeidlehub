import { create } from "zustand";
import {
  dataSchema,
  defaults,
  seed,
  canOpenAccount,
  type HubData,
  type Settings,
} from "@/services/domain";
import { desktopBridge } from "@/adapters/desktop";
import { toast } from "sonner";
export type Notice = { id: string; title: string; body: string; time: number; read: boolean };
type State = HubData & {
  ready: boolean;
  now: number;
  started: number;
  notices: Notice[];
  initialize: () => void;
  update: (patch: Partial<HubData>) => void;
  configure: (patch: Partial<Settings>) => void;
  tick: () => void;
  notify: (notice: Notice) => void;
  markRead: () => void;
  reset: (demo: boolean) => void;
};
function persist(data: HubData) {
  try {
    localStorage.setItem("pokeidle-hub-v1", JSON.stringify(data));
  } catch {
    toast.error("Não foi possível salvar. Verifique o espaço de armazenamento do navegador.");
  }
}
export const useHub = create<State>((set, get) => ({
  accounts: [],
  channels: [],
  boosts: [],
  settings: defaults,
  ready: false,
  now: 0,
  started: 0,
  notices: [],
  initialize: () => {
    if (get().ready) return;
    const now = Date.now();
    let data = seed(now);
    try {
      const raw = localStorage.getItem("pokeidle-hub-v1");
      if (raw) data = dataSchema.parse(JSON.parse(raw));
    } catch {
      toast.error("Dados locais inválidos. Os exemplos foram restaurados.");
    }
    const accounts = data.accounts.map((a) => ({
      ...a,
      open: data.settings.restoreAccounts && a.open && canOpenAccount(a, !!desktopBridge()),
    }));
    const channels = data.channels.map((c) => ({
      ...c,
      open: data.settings.restoreLives && c.open,
    }));
    set({ ...data, accounts, channels, now, started: now, ready: true });
  },
  update: (patch) => {
    const s = get();
    const data = dataSchema.safeParse({
      accounts: s.accounts,
      channels: s.channels,
      boosts: s.boosts,
      settings: s.settings,
      ...patch,
    });
    if (!data.success) {
      toast.error(data.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }
    const validated = {
      ...data.data,
      accounts: data.data.accounts.map((a) => ({
        ...a,
        open: a.open && canOpenAccount(a, !!desktopBridge()),
      })),
    };
    set(validated);
    persist(validated);
  },
  configure: (patch) => get().update({ settings: { ...get().settings, ...patch } }),
  tick: () => {
    const now = Date.now();
    set({ now });
    const s = get();
    if (!s.settings.notifications) return;
    for (const b of s.boosts) {
      if (b.status !== "active") continue;
      const expired = b.expiresAt <= now;
      const soon = b.expiresAt - now <= s.settings.warningMinutes * 60000;
      if (soon)
        get().notify({
          id: `${b.id}-${expired ? "expired" : "soon"}`,
          title: expired ? "Boost expirado" : "Boost próximo de expirar",
          body: `${b.name} · Conta ${b.accountId}${b.demo ? " · Demonstração" : ""}`,
          time: now,
          read: false,
        });
    }
  },
  notify: (notice) => {
    if (get().notices.some((n) => n.id === notice.id)) return;
    set((s) => ({ notices: [notice, ...s.notices].slice(0, 100) }));
  },
  markRead: () => set((s) => ({ notices: s.notices.map((n) => ({ ...n, read: true })) })),
  reset: (demo) => {
    const data = demo
      ? seed(Date.now())
      : { accounts: [], channels: [], boosts: [], settings: { ...defaults, demo: false } };
    get().update(data);
    set({ notices: [] });
  },
}));
