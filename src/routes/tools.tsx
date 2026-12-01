import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  currencyPairsQuery,
  eaCategoriesQuery,
  productsPageQuery,
  type ProductListParams,
} from "@/lib/api";
import {
  ListingView,
  ListingPending,
  ListingError,
  pageOutOfRange,
} from "@/components/ListingView";
import { listingHead } from "@/lib/seo";
import { BRAND } from "@/config/brand";

const str = z.union([z.string(), z.number()]).transform(String).optional().catch(undefined);
// Bad values are dropped instead of failing the route.
const searchSchema = z.object({
  q: str,
  platform: z.enum(["MT4", "MT5"]).optional().catch(undefined),
  ea_category: str,
  currency_pair: str,
  sort: z.enum(["popular", "price-asc", "price-desc"]).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
});
type ToolsSearch = z.infer<typeof searchSchema>;

const HEADING = "All Tools";
const INTRO = `Browse every published Expert Advisor and trading tool reviewed on ${BRAND.name}. Filter by platform, category or currency pair.`;

const hasFilter = (s: ToolsSearch) =>
  !!(s.q || s.platform || s.ea_category || s.currency_pair || (s.sort && s.sort !== "popular"));

export const Route = createFileRoute("/tools")({
  validateSearch: (s) => searchSchema.parse(s),
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ context, deps }) => {
    const [data] = await Promise.all([
      context.queryClient.ensureQueryData(productsPageQuery(deps.search as ProductListParams)),
      context.queryClient.ensureQueryData(eaCategoriesQuery()),
      context.queryClient.ensureQueryData(currencyPairsQuery()),
    ]);
    if (pageOutOfRange(data, deps.search.page)) throw notFound();
    return { data, search: deps.search };
  },
  head: ({ loaderData }) =>
    listingHead({
      title: HEADING,
      description: INTRO,
      path: "/tools",
      ...(loaderData?.search.page ? { page: loaderData.search.page } : {}),
      canonicalIgnoresPage: !!loaderData && hasFilter(loaderData.search),
      noindex: loaderData?.data.meta.total === 0,
    }),
  pendingComponent: () => <ListingPending heading={HEADING} />,
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
  component: ToolsPage,
});

const field =
  "min-h-[44px] w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ToolsPage() {
  const { data } = Route.useLoaderData();
  const search = Route.useSearch();
  const { data: cats } = useSuspenseQuery(eaCategoriesQuery());
  const { data: pairs } = useSuspenseQuery(currencyPairsQuery());
  const navigate = useNavigate({ from: "/tools" });
  const set = (patch: Partial<ToolsSearch>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch, page: undefined }) });

  const leaves = cats.filter((c) => !cats.some((o) => o.parent_slug === c.slug));
  const label = (c: (typeof cats)[number]) => {
    const parent = cats.find((p) => p.slug === c.parent_slug);
    return parent ? `${parent.name} - ${c.name}` : c.name;
  };

  const buildHref = (n: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...search, page: n > 1 ? n : undefined })) {
      if (v !== undefined) qs.set(k, String(v));
    }
    const s = qs.toString();
    return s ? `/tools?${s}` : "/tools";
  };

  const toolbar = (
    <form
      role="search"
      aria-label="Filter tools"
      data-testid="tools-filters"
      className="rounded-2xl border border-border/60 bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        set({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() || undefined });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.5fr_1fr_1.2fr_auto]">
        <input
          key={search.q ?? ""}
          name="q"
          type="search"
          aria-label="Search tools"
          placeholder="Search EAs…"
          defaultValue={search.q ?? ""}
          className={`${field} sm:col-span-2 lg:col-span-1`}
        />
        <select
          aria-label="Platform"
          className={field}
          value={search.platform ?? ""}
          onChange={(e) =>
            set({ platform: (e.target.value || undefined) as ToolsSearch["platform"] })
          }
        >
          <option value="">All platforms</option>
          <option value="MT4">MT4</option>
          <option value="MT5">MT5</option>
        </select>
        <select
          aria-label="Category"
          className={field}
          value={search.ea_category ?? ""}
          onChange={(e) => set({ ea_category: e.target.value || undefined })}
        >
          <option value="">All categories</option>
          {leaves.map((c) => (
            <option key={c.slug} value={c.slug}>
              {label(c)}
            </option>
          ))}
        </select>
        <select
          aria-label="Currency pair"
          className={field}
          value={search.currency_pair ?? ""}
          onChange={(e) => set({ currency_pair: e.target.value || undefined })}
        >
          <option value="">All pairs</option>
          {pairs.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.symbol}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort"
          className={field}
          value={search.sort ?? "popular"}
          onChange={(e) => set({ sort: e.target.value as ToolsSearch["sort"] })}
        >
          <option value="popular">Most popular</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <button type="submit" className={`${field} font-semibold text-primary`}>
          Search
        </button>
      </div>
      <p
        className="mt-3 text-sm text-muted-foreground"
        data-testid="tools-count"
        aria-live="polite"
      >
        {data.meta.total} {data.meta.total === 1 ? "product" : "products"}
      </p>
    </form>
  );

  return (
    <ListingView
      heading={HEADING}
      intro={INTRO}
      breadcrumbs={[{ label: "Home", href: "/" }, { label: HEADING }]}
      data={data}
      buildHref={buildHref}
      toolbar={toolbar}
    />
  );
}
