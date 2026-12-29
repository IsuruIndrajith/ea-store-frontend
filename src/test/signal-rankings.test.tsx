import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { cloneElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (orig) => ({
  ...(await orig<typeof import("@tanstack/react-router")>()),
  Link: ({
    to,
    params,
    children,
    ...r
  }: {
    to: string;
    params?: { slug: string };
    children: unknown;
    search?: unknown;
    hash?: unknown;
  }) => {
    const { search: _s, hash: _h, ...rest } = r;
    return (
      <a href={params ? to.replace("$slug", params.slug) : to} {...rest}>
        {children as never}
      </a>
    );
  },
}));

// jsdom and SSR give ResponsiveContainer no size; give the chart one so its SVG renders.
let chartSize = false;
vi.mock("recharts", async (orig) => {
  const real = await orig<typeof import("recharts")>();
  return {
    ...real,
    ResponsiveContainer: (p: { children: ReactElement }) =>
      chartSize ? (
        cloneElement(p.children as ReactElement<{ width: number; height: number }>, {
          width: 600,
          height: 288,
        })
      ) : (
        <real.ResponsiveContainer {...p} />
      ),
  };
});

import { routeTree } from "@/routeTree.gen";
import { ApiError, signalDetailQuery, type SignalDetail, type SignalRow } from "@/lib/api";
import { DetailView, LiveSignalLink, RankingsView } from "@/components/SignalRankings";
import { Route as IndexRoute } from "@/routes/live-signal-ea.index";
import { Route as SlugRoute } from "@/routes/live-signal-ea.$slug";
import { ListingView } from "@/components/ListingView";
import { GrowthTooltip } from "@/components/SignalGrowth";

const row = (i: number, o: Partial<SignalRow> = {}): SignalRow => ({
  rank: i,
  product: {
    slug: `ea-${i}`,
    name: `EA ${i}`,
    version: "1.0",
    thumbnail_url: null,
    url: `/product/ea-${i}`,
  },
  score: 80,
  growth_pct: 50,
  monthly_gain_pct: 5,
  max_drawdown_pct: 10,
  profit_factor: 2,
  recovery_factor: 3,
  win_rate_pct: 70,
  weeks: 40,
  trades: 300,
  curve: [1, 2, 3, 4],
  updated_at: null,
  stats_updated_at: null,
  ...o,
});
const detail: SignalDetail = {
  ...row(1),
  product: { ...row(1).product, buy_url: "https://shop.example/buy" },
  sharpe: 1.2,
  trades_per_week: 5,
  avg_holding_hours: 6,
  long_pct: 60,
  symbols: ["XAUUSD"],
  monthly_returns: { "2026": { "1": 5.2, "2": -1.1 } },
  equity: 1000,
  currency: "USD",
  score_breakdown: {
    return_vs_drawdown: 90,
    drawdown: 80,
    profit_factor: 70,
    recovery_factor: 60,
    track_record: 50,
    consistency: 40,
  },
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("signal rankings", () => {
  it("/live-signal-ea resolves to its own route, not the splat", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    expect(router.matchRoutes("/live-signal-ea").at(-1)?.routeId).toBe("/live-signal-ea/");
    expect(router.matchRoutes("/live-signal-ea/x").at(-1)?.routeId).toBe("/live-signal-ea/$slug");
  });
  it("bare /live-signal-ea and ?sort=score validate to no sort (no redirect)", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const search = (q: object) => router.matchRoutes("/live-signal-ea", q).at(-1)?.search;
    expect(search({})).toStrictEqual({ sort: undefined });
    expect(search({ sort: "score" })).toStrictEqual({ sort: undefined });
    expect(search({ sort: "weeks" })).toStrictEqual({ sort: "weeks" });
  });
  it("splits top 10 from the rest and keeps API rank", () => {
    const rows = Array.from({ length: 12 }, (_, i) => row(i + 1));
    const html = renderToStaticMarkup(<RankingsView rows={rows} sort="score" onSort={() => {}} />);
    expect(html).toContain("Top 10 live-signal EAs");
    expect(html).toContain("More live-signal EAs");
    expect(html.match(/data-testid="ranking-row"/g)).toHaveLength(12);
    expect(html).toContain('href="/live-signal-ea/ea-11"');
  });
  it("reflects the sort param and omits the rest section for <=10 rows", () => {
    const html = renderToStaticMarkup(
      <RankingsView rows={[row(1)]} sort="drawdown" onSort={() => {}} />,
    );
    expect(html).toMatch(/aria-pressed="true"[^>]*>Max DD</);
    expect(html).not.toContain("More live-signal EAs");
  });
  it("shows n/a for null values", () => {
    const html = renderToStaticMarkup(
      <RankingsView
        rows={[row(1, { score: null, monthly_gain_pct: null, profit_factor: null, curve: null })]}
        sort="score"
        onSort={() => {}}
      />,
    );
    expect(html).toContain(">n/a<");
    expect(html).not.toContain("NaN");
  });
  it("shows the empty state", () => {
    expect(
      renderToStaticMarkup(<RankingsView rows={[]} sort="score" onSort={() => {}} />),
    ).toContain("rankings-empty");
  });
  it("detail renders buy button, risk warning, heatmap and footer", () => {
    const html = renderToStaticMarkup(<DetailView d={detail} now={Date.parse("2026-12-18")} />);
    expect(html).toContain('href="https://shop.example/buy"');
    expect(html).toContain("risk-warning");
    expect(html).toContain("monthly-heatmap");
    expect(html).toContain("Source: MQL5 signal data.");
    expect(html).not.toContain("mql5.com");
    const url = "https://www.mql5.com/en/signals/1";
    expect(renderToStaticMarkup(<DetailView d={{ ...detail, signal_url: url }} />)).toContain(
      `href="${url}" target="_blank"`,
    );
  });
  it("detail shows the five figures at the top", () => {
    const html = renderToStaticMarkup(<DetailView d={{ ...detail, days: 283 }} />);
    const top = html.slice(html.indexOf('data-testid="figures"'), html.indexOf("How the account moved"));
    for (const v of ["5%", "10%", "50%", "2.00", "283"]) expect(top).toContain(`>${v}</dd>`);
  });
  it("detail hides the heatmap when monthly_returns is null", () => {
    expect(
      renderToStaticMarkup(<DetailView d={{ ...detail, monthly_returns: null }} />),
    ).not.toContain("monthly-heatmap");
  });
  it("detail query maps a 404 to null (route throws notFound)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ message: "nope" }), { status: 404 })),
    );
    const q = signalDetailQuery("missing");
    await expect((q.queryFn as () => Promise<unknown>)()).resolves.toBeNull();
    expect(ApiError).toBeDefined();
  });
});

const metaOf = (h: { meta?: Array<Record<string, string>> }, k: string) => {
  const m = h.meta?.find((x) => x["name"] === k || x["property"] === k || (k === "title" && x["title"]));
  return k === "title" ? m?.["title"] : m?.["content"];
};
const loaderCtx = (cats: () => Promise<unknown>) => {
  const queryClient = new QueryClient();
  queryClient.ensureQueryData = (async (o: { queryKey: unknown[] }) =>
    o.queryKey[0] === "ea-categories" ? cats() : [row(1)]) as never;
  return { context: { queryClient }, deps: { sort: "score" } } as never;
};
const cat = {
  path: "live-signal-ea",
  meta_title: "Custom T",
  meta_description: null,
  intro: "Editor intro",
};

describe("signal SEO", () => {
  it("rankings: category copy wins, intro is the description fallback and shows under the H1", async () => {
    const d = await (IndexRoute.options.loader as (c: never) => Promise<{ rows: SignalRow[]; cat: { intro: string | null } | null }>)(loaderCtx(async () => [cat]));
    const h = IndexRoute.options.head!({ loaderData: d } as never) as never;
    expect(metaOf(h, "title")).toBe("Custom T | Top10EA");
    expect(metaOf(h, "description")).toBe("Editor intro");
    expect(
      renderToStaticMarkup(
        <RankingsView rows={d.rows} intro={d.cat?.intro ?? null} sort="score" onSort={() => {}} />,
      ),
    ).toContain("Editor intro");
  });
  it("rankings: missing or failed categories fall back to the defaults", async () => {
    for (const cats of [
      async () => [],
      async () => {
        throw new Error("down");
      },
    ]) {
      const d = await (IndexRoute.options.loader as (c: never) => Promise<{ rows: SignalRow[]; cat: { intro: string | null } | null }>)(loaderCtx(cats));
      expect(d.cat).toBeNull();
      const h = IndexRoute.options.head!({ loaderData: d } as never) as never;
      expect(metaOf(h, "title")).toBe("Top 10 Live Signal EAs Ranked by Real Results | Top10EA");
    }
  });
  it("detail: title and robots passthrough", () => {
    vi.stubEnv("VITE_SITE_ENV", "production");
    const d = { ...detail, product: { ...detail.product, robots: "noindex,follow" } };
    const h = SlugRoute.options.head!({ loaderData: d } as never) as never;
    expect(metaOf(h, "title")).toBe(
      "EA 1 v1.0 Live Results: Gain & Drawdown | Top10EA",
    );
    expect(metaOf(h, "robots")).toBe("noindex,follow");
  });
  it("product page link is shown only with live_signal_url", () => {
    expect(renderToStaticMarkup(<LiveSignalLink url="/live-signal-ea/x" />)).toContain('href="/live-signal-ea/x"');
    expect(renderToStaticMarkup(<LiveSignalLink url={null} />)).toBe("");
  });
  it("category listings link to the rankings", () => {
    const data = { data: [], meta: { current_page: 1, last_page: 1, per_page: 24, total: 0 } };
    const html = renderToStaticMarkup(
      <ListingView
        heading="H"
        intro={null}
        breadcrumbs={[{ label: "H" }]}
        data={data}
        buildHref={() => "/"}
      />,
    );
    expect(html).toContain('href="/live-signal-ea"');
  });
});

const full: SignalDetail = {
  ...detail,
  growth_history: [
    [0, "2026-09-24", 0],
    [1, "2026-09-24", -12.5],
    [376, "2026-12-17", 123.34],
  ],
  trades: 361, // differs from the history's 376 on purpose
  profit: -120.5,
  balance: 2000,
  initial_deposit: 1000,
  deposits: 0,
  withdrawals: null,
  algo_trading_pct: 100,
  max_deposit_load_pct: 0,
  trading_activity_pct: 42.5,
};
const dom = (d: SignalDetail) => {
  const el = document.createElement("div");
  el.innerHTML = renderToStaticMarkup(<DetailView d={d} />);
  return el;
};
const q = (el: Element, id: string) => el.querySelector(`[data-testid="${id}"]`);

describe("signal growth details", () => {
  it("panel: order, money, negative profit, 0 is a value and null is a dash", () => {
    const rows = [...dom(full).querySelectorAll('[data-testid="account-row"]')];
    expect(rows.map((r) => r.querySelector("dt")?.textContent)).toEqual([
      "Gain",
      "Profit",
      "Equity",
      "Balance",
      "Initial deposit",
      "Withdrawals",
      "Deposits",
    ]);
    expect(rows.map((r) => r.querySelector("dd")?.textContent)).toEqual([
      "+50.0%",
      "-120.50 USD",
      "1,000.00 USD",
      "2,000.00 USD",
      "1,000.00 USD",
      "—",
      "0.00 USD",
    ]);
    expect(rows[1]?.querySelector("dd")?.className).toContain("text-red-400");
    const bar = (i: number) => rows[i]?.querySelector<HTMLElement>('[data-testid="account-bar"]');
    expect(bar(0)?.style.width).toBe("100%");
    expect(bar(2)?.style.width).toBe("50%");
    expect(bar(5)).toBeNull();
    expect(bar(6)?.style.width).toBe("0%");
  });
  it("radar: six values (0 counts), hidden when any is null", () => {
    expect(q(dom(full), "signal-radar")?.getAttribute("aria-label")).toBe(
      "Signal profile. Algo trading 100.0%, Profit trades 70.0%, Loss trades 30.0%, Trading activity 42.5%, Max deposit load 0.0%, Maximum drawdown 10.0%.",
    );
    expect(q(dom({ ...full, trading_activity_pct: null }), "signal-radar")).toBeNull();
    expect(q(dom({ ...full, win_rate_pct: null }), "signal-radar")).toBeNull();
  });
  it("chart: label and caption are in server HTML; axes render once sized", () => {
    const server = dom(full);
    expect(server.querySelector('[aria-label^="Growth chart"]')?.getAttribute("aria-label")).toBe(
      "Growth chart: +123.3% growth, 376 trades, 2026-09-24 to 2026-12-17.",
    );
    expect(q(server, "growth-caption")?.textContent).toBe("2026-09-24 to 2026-12-17 · 376 trades");
    expect(server.textContent).toContain("Growth, %");
    expect(q(server, "sparkline")).toBeNull();
    chartSize = true;
    const el = dom(full);
    chartSize = false;
    expect(el.querySelector(".recharts-area-curve")?.getAttribute("stroke")).toBe("#0A84FF");
    expect(el.querySelector(".recharts-reference-line")).not.toBeNull();
    expect(el.querySelector(".recharts-yAxis .recharts-cartesian-axis-line")).toHaveAttribute(
      "orientation",
      "right",
    );
  });
  it("axis ticks are round and even, with no wasted band below zero", () => {
    const ticks = (last: number, low: number, high: number) => {
      chartSize = true;
      const el = dom({
        ...full,
        growth_history: [
          [0, "2026-09-24", 0],
          [1, "2026-09-25", low],
          [last, "2026-12-17", high],
        ],
      });
      chartSize = false;
      return ["xAxis", "yAxis"].map((a) =>
        [...el.querySelectorAll(`.recharts-${a} .recharts-cartesian-axis-tick-value`)].map((n) =>
          Number(n.textContent),
        ),
      );
    };
    expect(ticks(376, -0.4, 147)).toEqual([
      [0, 50, 100, 150, 200, 250, 300, 350],
      [0, 50, 100, 150],
    ]);
    expect(ticks(13, -42, 18)).toEqual([
      [0, 2, 4, 6, 8, 10, 12],
      [-60, -40, -20, 0, 20],
    ]);
    expect(ticks(2000, -80, -3)).toEqual([
      [0, 500, 1000, 1500, 2000],
      [-80, -60, -40, -20, 0],
    ]);
  });
  it("tooltip shows trade, date and growth", () => {
    const html = renderToStaticMarkup(
      <GrowthTooltip
        active
        payload={[{ payload: { trade: 7, date: "2026-10-01", growth: -3 } }]}
      />,
    );
    expect(html).toContain("Trade 7");
    expect(html).toContain("2026-10-01");
    expect(html).toContain("-3.0%");
  });
  it("short history falls back to the blue curve; no curve gives a dash", () => {
    const el = dom({ ...full, growth_history: [[0, "2026-09-24", 0]] });
    expect(q(el, "growth-fallback")).not.toBeNull();
    expect(q(el, "growth-chart")).toBeNull();
    expect(q(el, "sparkline")?.innerHTML).toContain("stroke-[#0A84FF]");
    const none = dom({ ...full, growth_history: null, curve: null });
    expect(q(none, "sparkline")).toBeNull();
    expect(q(none, "growth-fallback")?.parentElement?.textContent).toContain("—");
  });
  it("renders an old API response without the new fields", () => {
    const el = dom(detail);
    expect(q(el, "account-panel")?.textContent).toContain("Balance—");
    expect(q(el, "signal-radar")).toBeNull();
    expect(q(el, "growth-fallback")).not.toBeNull();
  });
});
