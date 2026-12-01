import { queryOptions } from "@tanstack/react-query";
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

export type { Product, Category, ProductExtended, ProductImage, SetReviewData, SetFile, ProductFaq, DetailedParameterGroup, LoadSetStep };

// import.meta.env is only available in the client bundle (Vite replaces it at build time).
// On the SSR server, fall back to process.env so server-side loaders can reach the backend.
export const API_URL =
  (import.meta.env["VITE_API_URL"] ??
    (typeof process !== "undefined" ? process.env["VITE_API_URL"] : undefined)) ||
  // Empty VITE_API_URL means the Vite proxy is configured; SSR needs an absolute URL.
  (typeof window === "undefined" ? "http://localhost:9000" : "");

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
    signal: init.signal ?? AbortSignal.timeout(10_000),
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
    const response = await apiRequest<{ data: Product }>(`/products/${encodeURIComponent(slug)}${qs}`);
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
  queryOptions({ queryKey: ["products", slug, previewToken], queryFn: () => getProduct(slug, previewToken) });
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
  sort?: "popular" | "price-asc" | "price-desc" | undefined;
  page?: number | undefined;
}
export const LISTING_PER_PAGE = 24;

/** GETs are retried twice with backoff on network errors and 5xx; 4xx is returned at once. */
async function getWithRetry<T>(path: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await apiRequest<T>(path);
    } catch (error) {
      const retryable = !(error instanceof ApiError) || error.status >= 500;
      if (!retryable || attempt >= 2) throw error;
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
    if (v !== undefined && v !== "" && k !== "page") qs.set(k, String(v));
  }
  qs.set("page", String(params.page ?? 1));
  qs.set("per_page", String(LISTING_PER_PAGE));
  return getWithRetry<ProductsPage>(`/products?${qs.toString()}`);
}

const FIVE_MIN = 5 * 60_000;
export const eaCategoriesQuery = () =>
  queryOptions({ queryKey: ["ea-categories"], queryFn: getEaCategories, staleTime: FIVE_MIN });
export const currencyPairsQuery = () =>
  queryOptions({ queryKey: ["currency-pairs"], queryFn: getCurrencyPairs, staleTime: FIVE_MIN });
export const productsPageQuery = (params: ProductListParams) =>
  queryOptions({ queryKey: ["products-page", params], queryFn: () => getProductsPage(params), staleTime: 60_000 });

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
  };
}

export async function getSetReview(slug: string, previewToken?: string): Promise<SetReview | null> {
  const qs = previewToken ? `?preview_token=${encodeURIComponent(previewToken)}` : "";
  try {
    const response = await apiRequest<{ data: SetReview }>(`/set-reviews/${encodeURIComponent(slug)}${qs}`);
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
  queryOptions({ queryKey: ["set-reviews", slug, previewToken], queryFn: () => getSetReview(slug, previewToken) });
export const setReviewsQuery = () =>
  queryOptions({ queryKey: ["set-reviews"], queryFn: getSetReviews });

export const discount = (p: Product) => Math.round((1 - p.sale_price / p.price) * 100);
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
