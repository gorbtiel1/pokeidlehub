import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { desktopBridge, partitions } from "@/adapters/desktop";
import { useHub } from "@/stores/hub";

type Wanted = { url: string; partition: string; muted?: boolean };

function markClosed(id: string) {
  const current = useHub.getState();
  if (id.startsWith("account-")) {
    const number = Number(id.slice(8));
    if (current.accounts.some((a) => a.id === number && a.open))
      current.update({ accounts: current.accounts.map((a) => a.id === number ? { ...a, open: false } : a) });
  } else if (id.startsWith("live-")) {
    const channel = id.slice(5);
    if (current.channels.some((c) => c.id === channel && c.open))
      current.update({ channels: current.channels.map((c) => c.id === channel ? { ...c, open: false } : c) });
  }
}

export function DesktopRuntime() {
  const ready = useHub((s) => s.ready);
  const accounts = useHub((s) => s.accounts);
  const channels = useHub((s) => s.channels);
  const layout = useHub((s) => s.settings.layout);
  const active = useRef(new Map<string, Wanted>());
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    const bridge = desktopBridge();
    if (!bridge?.onPageClosed) return;
    return bridge.onPageClosed((id) => {
      active.current.delete(id);
      markClosed(id);
    });
  }, []);
  useEffect(() => {
    const bridge = desktopBridge();
    if (!ready || !bridge) return;
    let outdated = false;
    queue.current = queue.current.catch(console.error).then(async () => {
      if (outdated) return;
      const wanted = new Map<string, Wanted>();
      for (const a of accounts.filter((a) => a.open && !a.demo))
        wanted.set("account-" + a.id, { url: a.url, partition: partitions.account(a.id) });
      for (const c of channels.filter((c) => c.open && !c.demo)) {
        const twitch = c.platform === "Twitch";
        wanted.set("live-" + c.id, {
          url: "https://" + (twitch ? "www.twitch.tv" : "kick.com") + "/" + c.slug,
          partition: twitch ? partitions.twitch : partitions.kick,
          muted: c.muted,
        });
      }
      for (const id of [...active.current.keys()]) {
        if (outdated) return;
        if (!wanted.has(id)) {
          await bridge.closePage(id);
          active.current.delete(id);
        }
      }
      for (const [id, target] of wanted) {
        if (outdated) return;
        try {
          const previous = active.current.get(id);
          if (!previous || previous.url !== target.url || previous.partition !== target.partition) {
            // A page may already have been opened by a direct user action; openPage is idempotent.
            await bridge.openPage(id, target.url, target.partition);
          }
          if (target.muted !== undefined && target.muted !== previous?.muted)
            await bridge.setMuted(id, target.muted);
          active.current.set(id, target);
        } catch {
          active.current.delete(id);
          markClosed(id);
          toast.error("Não foi possível abrir " + id + ". Confira a URL e o login.");
        }
      }
      await bridge.setLayout?.("lives", layout === "main" ? "auto" : layout);
    }).catch(() => toast.error("Não foi possível atualizar as janelas nativas."));
    return () => { outdated = true; };
  }, [ready, accounts, channels, layout]);
  return null;
}
