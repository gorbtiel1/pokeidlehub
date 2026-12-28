import { z } from "zod";
export const safeUrl = (raw: string) => {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
};
export const accountSchema = z.object({
  id: z.number().int().min(1).max(4),
  name: z.string().trim().min(1).max(40),
  color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  url: z.string().refine((v) => !!safeUrl(v), "Use uma URL HTTPS válida"),
  pokemon: z.string().max(40),
  level: z.number().min(0).max(100000),
  open: z.boolean(),
  lastAccess: z.number(),
  demo: z.boolean(),
});
export const channelSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1).max(60),
  slug: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  platform: z.enum(["Twitch", "Kick"]),
  favorite: z.boolean(),
  category: z.string().max(60),
  points: z.number().min(0),
  open: z.boolean(),
  muted: z.boolean(),
  demo: z.boolean(),
});
export const boostSchema = z
  .object({
    id: z.string(),
    name: z.string().trim().min(1).max(60),
    type: z.string().min(1).max(40),
    accountId: z.number().int().min(1).max(4),
    source: z.string().max(80),
    multiplier: z.number().positive().max(1000),
    startedAt: z.number(),
    expiresAt: z.number(),
    status: z.enum(["active", "used", "expired"]),
    notes: z.string().max(500),
    demo: z.boolean(),
  })
  .refine((v) => v.expiresAt > v.startedAt, "A expiração deve ser posterior à ativação");
export const settingsSchema = z.object({
  demo: z.boolean(),
  theme: z.enum(["dark", "light"]),
  accent: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  fontSize: z.number().min(11).max(18),
  compact: z.boolean(),
  zoom: z.number().min(75).max(125),
  restoreAccounts: z.boolean(),
  restoreLives: z.boolean(),
  shortcuts: z.boolean(),
  notifications: z.boolean(),
  warningMinutes: z.number().min(1).max(60),
  liveLimit: z.number().int().min(1).max(100),
  volume: z.number().min(0).max(100),
  layout: z.string(),
  huntUrl: z.string().refine((v) => v === "" || !!safeUrl(v)),
  huntFavorites: z.array(z.string().refine((v) => !!safeUrl(v))),
  muted: z.boolean(),
});
export const dataSchema = z.object({
  accounts: z
    .array(accountSchema)
    .max(4)
    .refine((a) => new Set(a.map((v) => v.id)).size === a.length),
  channels: z.array(channelSchema).refine((a) => new Set(a.map((v) => v.id)).size === a.length),
  boosts: z.array(boostSchema),
  settings: settingsSchema,
});
export type Account = z.infer<typeof accountSchema>;
export type Channel = z.infer<typeof channelSchema>;
export type Boost = z.infer<typeof boostSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type HubData = z.infer<typeof dataSchema>;
export const defaults: Settings = {
  demo: true,
  theme: "dark",
  accent: "#FFBE45",
  fontSize: 13,
  compact: false,
  zoom: 100,
  restoreAccounts: true,
  restoreLives: true,
  shortcuts: true,
  notifications: true,
  warningMinutes: 5,
  liveLimit: 8,
  volume: 50,
  layout: "auto",
  huntUrl: "",
  huntFavorites: [],
  muted: false,
};
export function seed(now: number): HubData {
  const names = ["Red", "Blue", "Leaf", "Gold"];
  const mons = ["Charizard", "Blastoise", "Venusaur", "Pikachu"];
  const colors = ["#FFBE45", "#60A5FA", "#22C55E", "#A78BFA"];
  return {
    settings: { ...defaults },
    accounts: names.map((name, i) => ({
      id: i + 1,
      name,
      color: colors[i] ?? "#FFBE45",
      pokemon: mons[i] ?? "",
      level: [142, 128, 136, 98][i] ?? 0,
      url: "https://pokeidle.com",
      open: true,
      lastAccess: now,
      demo: true,
    })),
    channels: [
      ["PokeMestre", "pokemestre", "Twitch"],
      ["Alanzoka", "alanzoka", "Twitch"],
      ["PokeFarm", "pokefarm", "Kick"],
      ["Poké Adventures", "pokeadventures", "Twitch"],
    ].map((v, i) => ({
      id: `demo-${i}`,
      name: v[0] ?? "",
      slug: v[1] ?? "",
      platform: v[2] === "Kick" ? "Kick" : "Twitch",
      favorite: i !== 3,
      category: "PokeIdle",
      points: 0,
      open: i < 3,
      muted: true,
      demo: true,
    })),
    boosts: [
      ["Boost de experiência", "Experiência", 1, 2, 92],
      ["Boost de ouro", "Ouro", 2, 2, 38],
      ["Shiny boost", "Shiny", 3, 1.5, 4],
      ["Boost de experiência", "Experiência", 4, 2, 124],
    ].map((v, i) => ({
      id: `boost-${i}`,
      name: String(v[0]),
      type: String(v[1]),
      accountId: Number(v[2]),
      multiplier: Number(v[3]),
      source: i === 2 ? "Kick" : "Twitch",
      startedAt: now - 36 * 60000,
      expiresAt: now + Number(v[4]) * 60000,
      status: "active",
      notes: "Exemplo demonstrativo",
      demo: true,
    })),
  };
}
export function remaining(boost: Boost, now: number) {
  return boost.status === "active" ? Math.max(0, boost.expiresAt - now) : 0;
}
export function boostState(boost: Boost, now: number) {
  return boost.status === "active" && boost.expiresAt <= now ? "expired" : boost.status;
}
export function duration(ms: number) {
  const n = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
export function parseChannel(raw: string, platform: "Twitch" | "Kick") {
  let slug = raw.trim();
  if (slug.includes("://")) {
    const url = safeUrl(slug);
    if (!url) throw new Error("Use uma URL HTTPS válida.");
    const u = new URL(url);
    if (u.hostname === "twitch.tv" || u.hostname === "www.twitch.tv") platform = "Twitch";
    else if (u.hostname === "kick.com" || u.hostname === "www.kick.com") platform = "Kick";
    else throw new Error("Informe um canal da Twitch ou Kick.");
    slug = u.pathname.split("/").filter(Boolean)[0] ?? "";
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(slug)) throw new Error("Nome de canal inválido.");
  return { slug: slug.toLowerCase(), platform };
}
export function exportData(data: HubData) {
  return dataSchema.parse(data);
}
export function downloadJson(data: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function openFavorites(channels: Channel[], limit: number) {
  let slots = Math.max(0, limit - channels.filter((c) => c.open).length);
  return channels.map((c) => {
    if (c.open || !c.favorite || slots === 0) return c;
    slots--;
    return { ...c, open: true };
  });
}
export function canOpenAccount(account: Account, desktop: boolean) {
  return account.demo || desktop;
}
