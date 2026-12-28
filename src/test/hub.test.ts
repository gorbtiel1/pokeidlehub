import { describe, it, expect } from "vitest";
import {
  dataSchema,
  seed,
  remaining,
  boostState,
  parseChannel,
  safeUrl,
  exportData,
  openFavorites,
  canOpenAccount,
} from "@/services/domain";
import { partitions } from "@/adapters/desktop";
describe("Regras do PokeIdle Hub", () => {
  it("conta real não pode ser aberta como perfil isolado no navegador", () => {
    const a = { ...seed(100000).accounts[0]!, demo: false };
    expect(canOpenAccount(a, false)).toBe(false);
    expect(canOpenAccount(a, true)).toBe(true);
    expect(canOpenAccount({ ...a, demo: true }, false)).toBe(true);
  });
  it("abrir favoritos preserva players existentes mesmo acima de um novo limite", () => {
    const channels = seed(100000).channels.map((c, i) => ({
      ...c,
      open: i === 3,
      favorite: i !== 3,
    }));
    const result = openFavorites(channels, 2);
    expect(result[3]?.open).toBe(true);
    expect(result.filter((c) => c.open).length).toBe(2);
    expect(openFavorites(result, 1).filter((c) => c.open).length).toBe(2);
  });
  it("aceita até quatro contas e rejeita quinta ou IDs duplicados", () => {
    const data = seed(100000);
    expect(dataSchema.safeParse(data).success).toBe(true);
    expect(
      dataSchema.safeParse({
        ...data,
        accounts: [...data.accounts, { ...data.accounts[0], id: 5 }],
      }).success,
    ).toBe(false);
    expect(
      dataSchema.safeParse({ ...data, accounts: [data.accounts[0], data.accounts[0]] }).success,
    ).toBe(false);
  });
  it("conta tempo restante sem valores negativos e calcula expiração", () => {
    const b = seed(100000).boosts[0]!;
    expect(remaining(b, b.expiresAt - 1500)).toBe(1500);
    expect(remaining(b, b.expiresAt + 1000)).toBe(0);
    expect(boostState(b, b.expiresAt)).toBe("expired");
  });
  it("boost utilizado não conta como ativo nem mantém contagem", () => {
    const b = { ...seed(100000).boosts[0]!, status: "used" as const };
    expect(remaining(b, 100000)).toBe(0);
    expect(boostState(b, 100000)).toBe("used");
  });
  it("identifica plataforma sem aceitar sites arbitrários", () => {
    expect(parseChannel("https://kick.com/PokeFarm", "Twitch")).toEqual({
      slug: "pokefarm",
      platform: "Kick",
    });
    expect(parseChannel("https://www.twitch.tv/red", "Kick")).toEqual({
      slug: "red",
      platform: "Twitch",
    });
    expect(() => parseChannel("https://example.com/red", "Twitch")).toThrow();
  });
  it("aceita somente URLs HTTPS sem credenciais", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("https://user:password@example.com")).toBeNull();
    expect(safeUrl("file:///etc/passwd")).toBeNull();
    expect(safeUrl("https://example.com")).toBe("https://example.com/");
  });
  it("partições de contas são independentes e persistentes", () => {
    expect(new Set([1, 2, 3, 4].map(partitions.account)).size).toBe(4);
    expect(partitions.account(1)).toBe("persist:pokeidle-account-1");
  });
  it("exports removem campos não permitidos incluindo credenciais", () => {
    const d = seed(100000);
    const exported = exportData({
      ...d,
      password: "private",
      accounts: d.accounts.map((a) => ({ ...a, cookies: "private" })),
    } as typeof d);
    expect(JSON.stringify(exported)).not.toContain("private");
    expect(dataSchema.safeParse(exported).success).toBe(true);
  });
});
