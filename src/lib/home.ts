import { queryOptions } from "@tanstack/react-query";
import { getProductsPage, getSetReviews, type Product, type SignalRow } from "@/lib/api";
import { LOW_DRAWDOWN_MAX_PCT } from "@/config/home";

/** The few product fields the homepage needs; the full records would add ~300 KB to the page. */
export interface HomeTool {
  slug: string;
  name: string;
  image: string | null;
  line: string;
  tags: string[];
  price: number;
  salePrice: number;
  buyUrl: string | null;
}
export type RankedTool = SignalRow & { tool?: HomeTool | undefined };

const MARKETS: [tag: string, pattern: RegExp][] = [
  ["Gold", /xau|gold/],
  ["Crypto", /btc|eth/],
  ["Oil", /oil|wti|xti/],
];

export function toHomeTool(p: Product): HomeTool {
  const pairs = p.currency_pairs ?? [];
  const indicator = (p.ea_categories ?? []).some((c) => c.startsWith("forex-indicator"));
  // The API also sends "Both".
  const platforms = /both/i.test(p.platform) ? ["MT4", "MT5"] : (p.platform.match(/MT[45]/g) ?? []);
  const kind = [indicator ? "Indicator" : "EA", platforms.join(" and ")].filter(Boolean);
  const market = [...pairs, p.market ?? ""].join(" ").toLowerCase();
  const shown = pairs.slice(0, 3).map((s) => s.toUpperCase());
  return {
    slug: p.slug,
    name: p.name,
    image: p.thumbnail_url ?? null,
    line: [kind.join(" for "), ...shown].join(", "),
    tags: [
      ...MARKETS.filter(([, re]) => re.test(market)).map(([tag]) => tag),
      ...platforms,
      ...(indicator ? ["Indicators"] : []),
    ],
    price: p.price,
    salePrice: p.sale_price,
    buyUrl: p.buy_url ?? null,
  };
}

// shortcut: one page of 48 (the API maximum) covers the whole catalogue; past 48 tools, search on the server.
export const homeToolsQuery = () =>
  queryOptions({
    queryKey: ["home", "tools"],
    queryFn: async () =>
      (await getProductsPage({ sort: "newest", per_page: 48 })).data.map(toHomeTool),
    staleTime: 60_000,
  });

/** Chosen and ordered in the store admin (EA Categories, Best Selling); empty while that is switched off. */
export const homeBestSellingQuery = () =>
  queryOptions({
    queryKey: ["home", "best-selling"],
    queryFn: async () =>
      (await getProductsPage({ ea_category: "best-selling", per_page: 5 })).data.map(toHomeTool),
    staleTime: 60_000,
  });

export const homeGuidesQuery = () =>
  queryOptions({
    queryKey: ["home", "guides"],
    queryFn: async () =>
      (await getSetReviews())
        .filter((r) => r.is_published && r.thumbnail_url)
        .slice(0, 3)
        .map((r) => ({
          slug: r.slug,
          title: (r.h1 ?? r.slug).split(" - ")[0]!,
          image: r.thumbnail_url!,
        })),
    staleTime: 60_000,
  });

export const daysInHistory = (r: SignalRow) => r.days ?? (r.weeks == null ? null : r.weeks * 7);

export const RANK_SORTS = [
  "Score",
  "Monthly gain",
  "Max DD",
  "Gain",
  "Profit factor",
  "Days in history",
] as const;
export type RankSort = (typeof RANK_SORTS)[number];

/** Unknown values always go last. */
export function sortRanked<T extends SignalRow>(rows: T[], sort: RankSort): T[] {
  const last = (v: number | null, sign: 1 | -1) => (v == null ? Infinity : sign * v);
  const key: Record<RankSort, (r: T) => number> = {
    Score: (r) => r.rank,
    "Monthly gain": (r) => last(r.monthly_gain_pct, -1),
    "Max DD": (r) => last(r.max_drawdown_pct, 1),
    Gain: (r) => last(r.growth_pct, -1),
    "Profit factor": (r) => last(r.profit_factor, -1),
    "Days in history": (r) => last(daysInHistory(r), -1),
  };
  return [...rows].sort((a, b) => key[sort](a) - key[sort](b) || a.rank - b.rank);
}

export const lowDrawdown = <T extends SignalRow>(rows: T[]) =>
  sortRanked(rows, "Max DD")
    .filter((r) => r.max_drawdown_pct != null && r.max_drawdown_pct <= LOW_DRAWDOWN_MAX_PCT)
    .slice(0, 3);

export const findTools = (tools: HomeTool[], tag: string, q: string) =>
  tools.filter(
    (t) =>
      (tag === "All" || t.tags.includes(tag)) &&
      t.name.toLowerCase().includes(q.trim().toLowerCase()),
  );

/** 17.39 -> "17.4%", 8 -> "8%", 1703.2 -> "1,703%" */
export const shortPct = (v: number | null) =>
  v == null
    ? "n/a"
    : `${v.toLocaleString("en-US", { maximumFractionDigits: Math.abs(v) < 100 ? 1 : 0 })}%`;

/** The five figures of a live signal, in the order every page shows them. */
export const FIGURES: {
  label: Exclude<RankSort, "Score">;
  meaning: string;
  value: (r: SignalRow) => string;
}[] = [
  {
    label: "Monthly gain",
    meaning: "The average growth per month since the start.",
    value: (r) => shortPct(r.monthly_gain_pct),
  },
  {
    label: "Max DD",
    meaning: "The deepest fall from the highest point of the account.",
    value: (r) => shortPct(r.max_drawdown_pct),
  },
  {
    label: "Gain",
    meaning: "The total growth since the start.",
    value: (r) => shortPct(r.growth_pct),
  },
  {
    label: "Profit factor",
    meaning: "The money won for every $1 lost.",
    value: (r) => r.profit_factor?.toFixed(2) ?? "n/a",
  },
  {
    label: "Days in history",
    meaning: "How long the signal has been running.",
    value: (r) => daysInHistory(r)?.toLocaleString("en-US") ?? "n/a",
  },
];
/** False for a signal without a single figure, e.g. one just added in the store. */
export const hasFigures = (r: SignalRow) => FIGURES.some((f) => f.value(r) !== "n/a");
