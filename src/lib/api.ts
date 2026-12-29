import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import {
  type Product,
  type Category,
  type ProductExtended,
  type ProductImage,
  type SetReviewData,
  type SetFile,
  type ProductFaq,
  type DetailedParameterGroup,
  type LoadSetStep,
} from "@/data/products";

export type {
  Product,
  Category,
  ProductExtended,
  ProductImage,
  SetReviewData,
  SetFile,
  ProductFaq,
  DetailedParameterGroup,
  LoadSetStep,
};

// import.meta.env is only available in the client bundle (Vite replaces it at build time).
// On the SSR server, fall back to process.env so server-side loaders can reach the backend.
export const API_URL =
  (import.meta.env["VITE_API_URL"] ??
    (typeof process !== "undefined" ? process.env["VITE_API_URL"] : undefined)) ||
  // Empty VITE_API_URL means the Vite proxy is configured; SSR needs an absolute URL.
  (typeof window === "undefined" ? "http://localhost:9000" : "");

/** Shared timeout/retry policy. SSR must answer fast when the API is down; the browser can wait longer. */
const IS_SSR = typeof window === "undefined";
export const REQUEST_TIMEOUT_MS = IS_SSR ? 2_500 : 10_000;
export const GET_RETRIES = IS_SSR ? 0 : 2;
/** Max wait for non-essential data (header labels) before falling back to seed values. */
export const OPTIONAL_DATA_CAP_MS = 800;

/** Resolves to null if the promise fails or takes longer than `ms`. */
export function withCap<T>(promise: Promise<T>, ms = OPTIONAL_DATA_CAP_MS): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout>;
  const cap = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise.catch(() => null), cap]).finally(() => clearTimeout(timer));
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!API_URL) throw new Error("The backend API URL is not configured.");

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  const token = typeof window !== "undefined" ? sessionStorage.getItem("ea-store-token") : null;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL.replace(/\/$/, "")}/api${path}`, {
    ...init,
    headers,
    signal: init.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const responseText = await response.text();
  let body: unknown = null;
  if (responseText) {
    try {
      body = JSON.parse(responseText);
    } catch (error) {
      if (response.ok) throw new Error("The backend returned an invalid response.");
      console.error("Could not parse an API error response.", error);
    }
  }
  if (!response.ok) {
    const data = body as { message?: string; errors?: Record<string, string[]> } | null;
    const message =
      data?.message ??
      Object.values(data?.errors ?? {})[0]?.[0] ??
      `Request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }
  return body as T;
}

export async function getProducts(): Promise<Product[]> {
  const response = await apiRequest<{ data: Product[] }>("/products");
  return response.data;
}
export async function getProduct(slug: string, previewToken?: string): Promise<Product | null> {
  const qs = previewToken ? `?preview_token=${encodeURIComponent(previewToken)}` : "";
  try {
    const response = await apiRequest<{ data: Product }>(
      `/products/${encodeURIComponent(slug)}${qs}`,
    );
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
export async function getCategories(): Promise<Category[]> {
  try {
    const response = await apiRequest<{ data: Category[] }>("/categories");
    return response.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    return [];
  }
}

export const productsQuery = () => queryOptions({ queryKey: ["products"], queryFn: getProducts });
export const productQuery = (slug: string, previewToken?: string) =>
  queryOptions({
    queryKey: ["products", slug, previewToken],
    queryFn: () => getProduct(slug, previewToken),
  });
export const categoriesQuery = () =>
  queryOptions({ queryKey: ["categories"], queryFn: getCategories });

// ─── Taxonomy + filtered/paginated products (API_CONTRACT sections 1-3) ──────

export interface EaCategory {
  slug: string;
  path: string;
  name: string;
  parent_slug: string | null;
  heading: string | null;
  intro: string | null;
  meta_title: string | null;
  meta_description: string | null;
  sort_order: number;
  product_count: number;
}
export interface CurrencyPair {
  slug: string;
  symbol: string;
  heading: string | null;
  intro: string | null;
  meta_title: string | null;
  meta_description: string | null;
  sort_order: number;
  product_count: number;
}
export interface ProductsPage {
  data: Product[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}
export interface ProductListParams {
  ea_category?: string | undefined;
  currency_pair?: string | undefined;
  platform?: string | undefined;
  q?: string | undefined;
  sort?: "popular" | "price-asc" | "price-desc" | "newest" | undefined;
  per_page?: number | undefined;
  page?: number | undefined;
}
export const LISTING_PER_PAGE = 24;

/** GETs are retried (GET_RETRIES, browser only) with backoff on network errors and 5xx; 4xx is returned at once. */
async function getWithRetry<T>(path: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await apiRequest<T>(path);
    } catch (error) {
      const retryable = !(error instanceof ApiError) || error.status >= 500;
      if (!retryable || attempt >= GET_RETRIES) throw error;
      await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
    }
  }
}

export async function getEaCategories(): Promise<EaCategory[]> {
  return (await getWithRetry<{ data: EaCategory[] }>("/ea-categories")).data;
}
export async function getCurrencyPairs(): Promise<CurrencyPair[]> {
  return (await getWithRetry<{ data: CurrencyPair[] }>("/currency-pairs")).data;
}
/** Always paginated (page + per_page sent), so the response carries `meta`. */
export async function getProductsPage(params: ProductListParams): Promise<ProductsPage> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && k !== "page" && k !== "per_page") qs.set(k, String(v));
  }
  qs.set("page", String(params.page ?? 1));
  qs.set("per_page", String(params.per_page ?? LISTING_PER_PAGE));
  return getWithRetry<ProductsPage>(`/products?${qs.toString()}`);
}

const FIVE_MIN = 5 * 60_000;
export const eaCategoriesQuery = () =>
  queryOptions({ queryKey: ["ea-categories"], queryFn: getEaCategories, staleTime: FIVE_MIN });
export const currencyPairsQuery = () =>
  queryOptions({ queryKey: ["currency-pairs"], queryFn: getCurrencyPairs, staleTime: FIVE_MIN });
export const productsPageQuery = (params: ProductListParams) =>
  queryOptions({
    queryKey: ["products-page", params],
    queryFn: () => getProductsPage(params),
    staleTime: 60_000,
  });

// ─── Set Reviews ─────────────────────────────────────────────────────────────

export interface SetReview {
  id: number;
  slug: string;
  product_slug?: string;
  h1?: string;
  meta_title?: string;
  meta_description?: string;
  focus_keyword?: string;
  thumbnail_url?: string;
  is_published: boolean;
  robots?: string | null;
  og_image?: string | null;
  updated_at?: string | null;
  content?: {
    seo_introduction?: string;
    specs_table?: string | Record<string, unknown>[];
    set_comparison_table?: string | Record<string, unknown>[];
    requirements_table?: string | Record<string, unknown>[];
    customization_guidance?: string;
    customization_cautions?: string;
    config_strengths_limitations?: string;
    who_should_use?: string;
    final_verdict?: string;
    product_page_cta?: string;
    review_methodology?: string;
    risk_disclaimer?: string;
    load_set_steps?: Array<{ platform: string; steps: string }>;
    detailed_parameter_analysis?: Array<{ group: string; table: string }>;
    set_files?: Array<{ name: string; body_md?: string }>;
    faqs?: Array<{ question: string; answer: string }>;
    images?: Array<{ url: string; alt_text?: string; caption?: string; section?: string }>;
    editor_images?: Array<{ url: string; alt_text?: string }>;
  };
}

export async function getSetReview(slug: string, previewToken?: string): Promise<SetReview | null> {
  const qs = previewToken ? `?preview_token=${encodeURIComponent(previewToken)}` : "";
  try {
    const response = await apiRequest<{ data: SetReview }>(
      `/set-reviews/${encodeURIComponent(slug)}${qs}`,
    );
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getSetReviews(): Promise<SetReview[]> {
  const response = await apiRequest<{ data: SetReview[] }>("/set-reviews");
  return response.data;
}

export const setReviewQuery = (slug: string, previewToken?: string) =>
  queryOptions({
    queryKey: ["set-reviews", slug, previewToken],
    queryFn: () => getSetReview(slug, previewToken),
  });
export const setReviewsQuery = () =>
  queryOptions({ queryKey: ["set-reviews"], queryFn: getSetReviews });

export const discount = (p: Product) => {
  const d = p.price > 0 ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
  return Number.isFinite(d) ? d : 0;
};
export const money = (n: number) => `$${n.toFixed(2)}`;

/** Converts a root-relative image path ( /images/eas/... ) to an absolute URL
 *  using the backend API origin. Already-absolute URLs pass through unchanged. */
export function imgUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("http")) return path;
  if (path.startsWith("/") && API_URL) {
    return API_URL.replace(/\/$/, "") + path;
  }
  return path;
}

// ─── MQL5 live-signal rankings (GET /api/signal-rankings) ────────────────────

export const SIGNAL_SORTS = [
  ["score", "Top10EA Score"],
  ["monthly_gain", "Monthly gain"],
  ["drawdown", "Max DD"],
  ["growth", "Gain"],
  ["profit_factor", "Profit factor"],
  ["weeks", "Days in history"],
  ["recovery_factor", "Recovery factor"],
  ["win_rate", "Win rate"],
] as const;
export type SignalSort = (typeof SIGNAL_SORTS)[number][0];

type N = number | null;
export interface SignalRow {
  rank: number;
  product: {
    slug: string;
    name: string;
    version: string | null;
    thumbnail_url: string | null;
    url: string;
    buy_url?: string | null;
    robots?: string | null;
  };
  score: N;
  growth_pct: N;
  monthly_gain_pct: N;
  max_drawdown_pct: N;
  profit_factor: N;
  recovery_factor: N;
  win_rate_pct: N;
  weeks: N;
  /** Missing from an older backend; read it through daysInHistory(). */
  days?: N;
  trades: N;
  curve: number[] | null;
  updated_at: string | null;
  stats_updated_at: string | null;
}
export interface SignalDetail extends SignalRow {
  sharpe: N;
  trades_per_week: N;
  avg_holding_hours: N;
  long_pct: N;
  symbols: string[] | null;
  monthly_returns: Record<string, Record<string, number>> | null;
  equity: N;
  currency: string | null;
  // Optional: an older backend omits these.
  signal_url?: string;
  /** [trade number, close date, growth %] */
  growth_history?: [number, string, number][] | null;
  profit?: N;
  balance?: N;
  initial_deposit?: N;
  deposits?: N;
  withdrawals?: N;
  algo_trading_pct?: N;
  max_deposit_load_pct?: N;
  trading_activity_pct?: N;
  score_breakdown: Record<
    | "return_vs_drawdown"
    | "drawdown"
    | "profit_factor"
    | "recovery_factor"
    | "track_record"
    | "consistency",
    N
  > | null;
}

/** [key, label, weight in %]; adds up to 100. */
export const SCORE_WEIGHTS: [keyof NonNullable<SignalDetail["score_breakdown"]>, string, number][] = [
  ["return_vs_drawdown", "Return vs drawdown", 30],
  ["drawdown", "Drawdown", 20],
  ["profit_factor", "Profit factor", 15],
  ["recovery_factor", "Recovery factor", 15],
  ["track_record", "Track record", 10],
  ["consistency", "Consistency", 10],
];

export const signalRankingsQuery = (sort: SignalSort = "score") =>
  queryOptions({
    queryKey: ["signal-rankings", sort],
    queryFn: () =>
      apiRequest<{ data: SignalRow[] }>(`/signal-rankings?sort=${sort}`).then((r) => r.data),
  });
/**
 * The ranking as an extra: null when it fails or is slow, so the page around it still works.
 * Call it after the data the page needs, never next to it: a busy API would time out both.
 */
export const optionalRankings = (queryClient: QueryClient): Promise<SignalRow[] | null> =>
  withCap(
    queryClient.ensureQueryData({ ...signalRankingsQuery(), retry: false, staleTime: 60_000 }),
  );
/**
 * The ranking from optionalRankings(), or the browser's own request when the server had to skip it.
 * Its own query key: a late answer in the server's cache would make server and browser print different pages.
 */
export const useRankings = (loaded: SignalRow[] | null) => {
  const late = useQuery({
    ...signalRankingsQuery(),
    queryKey: ["signal-rankings", "late"],
    enabled: loaded == null,
    staleTime: 60_000,
  });
  return loaded ?? late.data ?? null;
};
export const signalDetailQuery = (slug: string) =>
  queryOptions({
    queryKey: ["signal-rankings", "detail", slug],
    queryFn: async () => {
      try {
        return (
          await apiRequest<{ data: SignalDetail }>(`/signal-rankings/${encodeURIComponent(slug)}`)
        ).data;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
  });
