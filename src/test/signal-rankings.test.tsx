import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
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

import { routeTree } from "@/routeTree.gen";
import { ApiError, signalDetailQuery, type SignalDetail, type SignalRow } from "@/lib/api";
import { DetailView, RankingsView } from "@/components/SignalRankings";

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

afterEach(() => vi.unstubAllGlobals());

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
    expect(html).toMatch(/<option value="drawdown" selected/);
    expect(html).not.toContain("More live-signal EAs");
  });
  it("shows a dash for null values", () => {
    const html = renderToStaticMarkup(
      <RankingsView
        rows={[row(1, { score: null, monthly_gain_pct: null, profit_factor: null, curve: null })]}
        sort="score"
        onSort={() => {}}
      />,
    );
    expect(html).toContain("—");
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
