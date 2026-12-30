"use strict";
const account = /^account-([1-4])$/;
const live = /^live-[a-zA-Z0-9_-]{1,80}$/;
const allowed = new Set(["persist:twitch", "persist:kick", "persist:hunt", ...[1,2,3,4].map(n => "persist:pokeidle-account-" + n)]);
function partition(value) {
  if (!allowed.has(value)) throw new Error("Partição inválida");
  return value;
}
function https(value) {
  if (typeof value !== "string" || value.length > 4096) throw new Error("URL inválida");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Somente HTTPS sem credenciais");
  return url;
}
function page(id, raw, key) {
  partition(key);
  if (typeof id !== "string") throw new Error("ID inválido");
  const url = https(raw);
  const match = account.exec(id);
  if (match && key === "persist:pokeidle-account-" + match[1]) return { group: "accounts", url, key };
  if (id === "hunt" && key === "persist:hunt") return { group: "hunt", url, key };
  const host = url.hostname;
  if (live.test(id) && key === "persist:twitch" && ["twitch.tv","www.twitch.tv"].includes(host)) return { group: "lives", url, key };
  if (live.test(id) && key === "persist:kick" && ["kick.com","www.kick.com"].includes(host)) return { group: "lives", url, key };
  throw new Error("ID, URL ou partição incompatível");
}
function allowedNavigation(info, raw) {
  try {
    const next = https(raw);
    if (next.origin === info.url.origin) return true;
    if (info.key === "persist:twitch") return next.hostname === "twitch.tv" || next.hostname.endsWith(".twitch.tv");
    if (info.key === "persist:kick") return next.hostname === "kick.com" || next.hostname.endsWith(".kick.com");
    return false;
  } catch { return false; }
}
function grid(count, width, height, layout="auto") {
  if (!Number.isInteger(count) || count < 1) return [];
  const cols = layout === "1" ? 1 : layout === "2" ? Math.min(count,2) : layout === "4" ? Math.min(count,2) : layout === "6" || layout === "8" ? Math.min(count, 3) : Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  return Array.from({length:count}, (_, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = Math.floor(col * width / cols), y = Math.floor(row * height / rows);
    return { x, y, width: Math.floor((col+1)*width/cols)-x, height: Math.floor((row+1)*height/rows)-y };
  });
}
module.exports={partition,https,page,allowedNavigation,grid};
