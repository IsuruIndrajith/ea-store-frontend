import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import {
  currencyPairsQuery,
  eaCategoriesQuery,
  optionalRankings,
  useRankings,
  productsPageQuery,
  type ProductListParams,
} from "@/lib/api";
import {
  ListingView,
  ListingPending,
  ListingError,
  pageOutOfRange,
} from "@/components/ListingView";
import { btnPrimary, linkCls } from "@/components/PageParts";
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
    const rankings = await optionalRankings(context.queryClient);
    return { data, rankings, search: deps.search };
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
  "min-h-12 w-full min-w-0 rounded-lg border border-input bg-background px-3.5 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ToolsPage() {
  const { data, rankings: loaded } = Route.useLoaderData();
  const rankings = useRankings(loaded);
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

  // Two forms, one search: the text box is in the title band, the filters sit above the grid.
  const searchBox = (
    <form
      role="search"
      className="flex w-full max-w-[440px] flex-[1_1_300px] flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        set({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() || undefined });
      }}
    >
      <label htmlFor="tools-q" className="font-semibold">
        Search by name
      </label>
      <span className="flex gap-2">
        <input
          key={search.q ?? ""}
          id="tools-q"
          name="q"
          type="search"
          placeholder="Hedgehog, Arasaka"
          defaultValue={search.q ?? ""}
          className={`${field} min-h-14 flex-1 text-[17px]`}
        />
        <button type="submit" className={`shrink-0 ${btnPrimary}`}>
          Search
        </button>
      </span>
    </form>
  );

  const toolbar = (
    <div
      role="group"
      aria-label="Filter tools"
      data-testid="tools-filters"
      className="flex flex-wrap items-center justify-between gap-x-7 gap-y-4"
    >
      <p className="text-lg font-semibold" data-testid="tools-count" aria-live="polite">
        {data.meta.total} {data.meta.total === 1 ? "product" : "products"}
        {hasFilter(search) && (
          <Link to="/tools" className={`ml-4 text-base ${linkCls}`}>
            Clear filters
          </Link>
        )}
      </p>
      <div className="grid w-full grid-cols-2 gap-2.5 lg:w-auto lg:grid-cols-[auto_auto_auto_auto]">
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
      </div>
    </div>
  );

  return (
    <ListingView
      heading={HEADING}
      intro={INTRO}
      breadcrumbs={[{ label: "Home", href: "/" }, { label: HEADING }]}
      data={data}
      rankings={rankings}
      layout="grid"
      heroExtra={searchBox}
      buildHref={buildHref}
      toolbar={toolbar}
    />
  );
}
