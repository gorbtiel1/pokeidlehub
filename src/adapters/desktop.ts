import { safeUrl } from "@/services/domain";
export type ViewBounds = { x: number; y: number; width: number; height: number };
export interface DesktopBridge {
  version: string;
  showGroup?(group: "accounts" | "lives" | "hunt"): Promise<void>;
  setLayout?(group: "accounts" | "lives" | "hunt", layout: string): Promise<void>;
  openExternal?(url: string): Promise<void>;
  onPageClosed?(callback: (id: string) => void): () => void;
  createSession(partition: string): Promise<void>;
  openPage(id: string, url: string, partition: string): Promise<void>;
  closePage(id: string): Promise<void>;
  reloadPage(id: string): Promise<void>;
  navigate(id: string, direction: "back" | "forward"): Promise<void>;
  setBounds(id: string, bounds: ViewBounds): Promise<void>;
  setVisible(id: string, visible: boolean): Promise<void>;
  openWindow(id: string, url: string, partition: string): Promise<void>;
  setZoom(id: string, zoom: number): Promise<void>;
  setMuted(id: string, muted: boolean): Promise<void>;
  clearSession(partition: string, kind: "cookies" | "cache" | "all"): Promise<void>;
  getStatus(id: string): Promise<{ loading: boolean; url: string }>;
  getPerformance(): Promise<{ memoryMB: number; cpuPercent: number }>;
  saveSettings(data: string): Promise<void>;
  restoreSessions(): Promise<void>;
  notify(title: string, body: string): Promise<void>;
  setAlwaysOnTop(id: string, enabled: boolean): Promise<void>;
}
declare global {
  interface Window {
    pokeidleHub?: DesktopBridge;
  }
}
export const partitions = {
  account: (id: number) => `persist:pokeidle-account-${id}`,
  twitch: "persist:twitch",
  kick: "persist:kick",
};
export function desktopBridge() {
  return typeof window !== "undefined" ? window.pokeidleHub : undefined;
}
export function openExternal(url: string) {
  const safe = safeUrl(url);
  if (!safe) throw new Error("URL não permitida");
  const bridge = desktopBridge();
  if (bridge?.openExternal) void bridge.openExternal(safe).catch(console.error);
  else window.open(safe, "_blank", "noopener,noreferrer");
}
export async function openAccount(id: number, url: string) {
  const bridge = desktopBridge();
  if (!bridge) return false;
  const safe = safeUrl(url);
  if (!safe) throw new Error("URL não permitida");
  await bridge.createSession(partitions.account(id));
  await bridge.openPage(`account-${id}`, safe, partitions.account(id));
  return true;
}
