import { describe, expect, it } from "vitest";
import { SCORE_WEIGHTS, type Product, type SignalRow } from "@/lib/api";
import { findTools, lowDrawdown, shortPct, sortRanked, toHomeTool } from "@/lib/home";
import { THEME_KEY, THEME_SCRIPT } from "@/lib/theme";

const row = (rank: number, dd: number | null, gain: number | null, weeks: number | null) =>
  ({ rank, max_drawdown_pct: dd, monthly_gain_pct: gain, weeks }) as SignalRow;
const rows = [
  row(1, 25, 12.5, 60),
  row(2, 17.39, 26, 16),
  row(3, 8, 4, 120),
  row(4, null, null, null),
  row(5, 40, 20, 10),
];
const ranks = (r: SignalRow[]) => r.map((x) => x.rank).join();

const tool = (p: Partial<Record<keyof Product, unknown>>) =>
  toHomeTool({
    slug: "x",
    name: "X",
    platform: "MT5",
    market: "All pairs",
    price: 2,
    sale_price: 1,
    ...p,
  } as Product);

describe("homepage data", () => {
  it("sorts each way and always puts unknown values last", () => {
    expect(ranks(sortRanked(rows, "Score"))).toBe("1,2,3,4,5");
    expect(ranks(sortRanked(rows, "Smallest drop"))).toBe("3,2,1,5,4");
    expect(ranks(sortRanked(rows, "Highest gain"))).toBe("2,5,1,3,4");
    expect(ranks(sortRanked(rows, "Longest live"))).toBe("3,1,2,5,4");
  });
  it("lists only measured drawdowns up to 25% as low", () => {
    expect(ranks(lowDrawdown(rows))).toBe("3,2,1");
    expect(lowDrawdown([row(1, null, 1, 1), row(2, 40, 1, 1)])).toEqual([]);
  });
  it("describes and tags a tool from its real fields", () => {
    const t = tool({
      platform: "Both",
      currency_pairs: ["xauusd", "btcusd"],
      ea_categories: ["forex-indicator-mt4"],
    });
    expect(t.line).toBe("Indicator for MT4 and MT5, XAUUSD, BTCUSD");
    expect(t.tags).toEqual(["Gold", "Crypto", "MT4", "MT5", "Indicators"]);
    expect(t.buyUrl).toBeNull();
    expect(tool({}).line).toBe("EA for MT5");
    expect(tool({ platform: "MT4 & MT5" }).tags).toEqual(["MT4", "MT5"]);
    expect(tool({ platform: "TradingView" }).line).not.toMatch(/MT|for/);
  });
  it("filters by tag and name together", () => {
    const tools = [tool({ name: "Gold One", market: "XAUUSD" }), tool({ name: "Other" })];
    expect(findTools(tools, "All", "").length).toBe(2);
    expect(findTools(tools, "Gold", " gold ").map((t) => t.name)).toEqual(["Gold One"]);
    expect(findTools(tools, "Gold", "other")).toEqual([]);
  });
  it("prints percentages without noise and never NaN", () => {
    expect([17.39, 8, 0, null].map(shortPct)).toEqual(["17.4%", "8%", "0%", "n/a"]);
  });
  it("score weights add up to 100, and the drawdown ones to half", () => {
    const sum = (w: typeof SCORE_WEIGHTS) => w.reduce((n, [, , v]) => n + v, 0);
    expect(sum(SCORE_WEIGHTS)).toBe(100);
    expect(sum(SCORE_WEIGHTS.filter(([k]) => k.includes("drawdown")))).toBe(50);
  });
});

describe("theme script", () => {
  const run = (saved: string | null, deviceLight: boolean) => {
    document.documentElement.className = "";
    localStorage.clear();
    if (saved) localStorage.setItem(THEME_KEY, saved);
    new Function("matchMedia", THEME_SCRIPT)(() => ({ matches: deviceLight }));
    return document.documentElement.className;
  };
  it("uses the saved choice first, then the device setting", () => {
    expect(run(null, true)).toBe("light");
    expect(run(null, false)).toBe("");
    expect(run("dark", true)).toBe("");
    expect(run("light", false)).toBe("light");
  });
});
