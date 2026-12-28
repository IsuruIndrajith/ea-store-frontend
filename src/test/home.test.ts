import { describe, expect, it } from "vitest";
import { SCORE_WEIGHTS, type Product, type SignalRow } from "@/lib/api";
import { FIGURES, findTools, hasFigures, lowDrawdown, shortPct, sortRanked, toHomeTool } from "@/lib/home";
import { THEME_KEY, THEME_SCRIPT } from "@/lib/theme";

const row = (rank: number, dd: number | null, gain: number | null, weeks: number | null) =>
  ({ rank, max_drawdown_pct: dd, monthly_gain_pct: gain, weeks, growth_pct: null, profit_factor: null }) as SignalRow;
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
    expect(ranks(sortRanked(rows, "Max DD"))).toBe("3,2,1,5,4");
    expect(ranks(sortRanked(rows, "Monthly gain"))).toBe("2,5,1,3,4");
    expect(ranks(sortRanked(rows, "Days in history"))).toBe("3,1,2,5,4");
    const more = [
      { ...row(1, 1, 1, 1), growth_pct: 5, profit_factor: 1.2 },
      { ...row(2, 1, 1, 1), growth_pct: 50, profit_factor: null },
      { ...row(3, 1, 1, 1), growth_pct: null, profit_factor: 3 },
    ];
    expect(ranks(sortRanked(more, "Gain"))).toBe("2,1,3");
    expect(ranks(sortRanked(more, "Profit factor"))).toBe("3,1,2");
  });
  it("prints the five figures; days come from the store, or from weeks with an older one", () => {
    const r = { ...row(1, 35.3, 27.96, 51), growth_pct: 1703.2, profit_factor: 2.04, days: 359 };
    const print = (x: SignalRow) => FIGURES.map((f) => f.value(x));
    expect(print(r)).toEqual(["28%", "35.3%", "1,703%", "2.04", "359"]);
    const { days: _days, ...old } = r;
    expect(print(old)[4]).toBe("357");
    expect(print(rows[3]!)).toEqual(Array(5).fill("n/a"));
    expect([hasFigures(r), hasFigures(rows[3]!)]).toEqual([true, false]);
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
