import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { Product, SignalRow } from "@/lib/api";
import {
  barScale,
  btnPrimary,
  btnSoft,
  ClosingBand,
  DropGainLegend,
  endCls,
  h1Cls,
  mintButton,
  PageHero,
  type Crumb,
} from "@/components/PageParts";
import { ProductCard, ProductRow, RankedProductRow } from "@/components/ProductCard";
import { h2Cls, sectionCls, wrapCls } from "@/components/home/shared";
import { toHomeTool } from "@/lib/home";
import { fallbackIntro } from "@/lib/seo";
import { RiskWarning } from "@/components/RiskWarning";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export interface ListingPagination {
  currentPage: number;
  lastPage: number;
  /** Must return a real URL, e.g. page 1 -> "/pairs/xauusd", page 2 -> "/pairs/xauusd?page=2". */
  buildHref: (page: number) => string;
}

export interface ListingPageProps {
  /** The single H1. */
  heading: string;
  /** null/empty uses the neutral fallback intro. */
  intro?: string | null;
  /** Last item is the current page. First should be { label: "Home", href: "/" }. */
  breadcrumbs: Crumb[];
  products: Product[];
  /** Live ranking; null or missing when it could not be loaded. */
  rankings?: SignalRow[] | null | undefined;
  /** "ranked" lists tools with a live result first (pair and category pages). */
  layout?: "grid" | "ranked";
  pagination?: ListingPagination;
  /** "ready" with an empty `products` renders the empty state. */
  state?: "ready" | "loading" | "error";
  onRetry?: () => void;
  /** Right side of the title band ("grid"), or under the intro ("ranked"). */
  heroExtra?: ReactNode;
  /** Filter bar etc. Rendered between the title band and the products. */
  toolbar?: ReactNode;
}

/** Window of page numbers with null = ellipsis. */
function pageWindow(cur: number, last: number): (number | null)[] {
  const pages = new Set([1, last, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= last));
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - (sorted[i - 1] ?? 0) > 1 ? [null, n] : [n]));
}

const gridCls =
  "grid grid-cols-2 gap-x-3.5 gap-y-9 sm:gap-x-6 sm:gap-y-11 md:grid-cols-3 lg:grid-cols-4";

function Products({
  products,
  rankings,
  layout,
}: Pick<ListingPageProps, "products" | "rankings" | "layout">) {
  const bySlug = new Map((rankings ?? []).map((r) => [r.product.slug, r]));
  const max = barScale(rankings ?? []);
  const live = products
    .flatMap((p) => {
      const r = bySlug.get(p.slug);
      return r ? [{ p, r }] : [];
    })
    .sort((a, b) => a.r.rank - b.r.rank);

  if (layout !== "ranked" || live.length === 0)
    return (
      <>
        <div className="flex flex-wrap items-start justify-between gap-x-7 gap-y-2">
          <RiskWarning className="max-w-[62em] flex-[1_1_min(420px,100%)]" />
          {live.length > 0 && <DropGainLegend />}
        </div>
        <ul className={`mt-6 ${gridCls}`} data-testid="listing-grid">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              p={p}
              live={bySlug.get(p.slug)}
              max={max}
              showResult={rankings != null}
            />
          ))}
        </ul>
      </>
    );

  const rest = products.filter((p) => !bySlug.has(p.slug));
  return (
    <div data-testid="listing-grid">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className={h2Cls}>With a live result</h2>
        <DropGainLegend />
      </div>
      <RiskWarning className="mt-4" />
      <ol className="mt-5 flex flex-col gap-2.5">
        {live.map(({ p, r }) => (
          <RankedProductRow key={p.id} p={p} live={r} max={max} />
        ))}
      </ol>
      {rest.length > 0 && (
        <div className={sectionCls}>
          <h2 className={h2Cls}>More tools</h2>
          <p className="mt-3 text-lg text-muted-foreground">
            These have no scored live signal yet.
          </p>
          <ul className="mt-8 grid gap-x-12 gap-y-9 lg:grid-cols-2">
            {rest.map((p) => (
              <ProductRow key={p.id} tool={toHomeTool(p)} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** "XAUUSD" is set very large; a longer heading from the store keeps the normal size. */
const giantCls =
  "font-display text-[clamp(4rem,15.5vw,14.4rem)] font-semibold leading-[0.86] tracking-[-0.06em]";

export function ListingPage({
  heading,
  intro,
  breadcrumbs,
  products,
  rankings,
  layout = "grid",
  pagination,
  state = "ready",
  onRetry,
  heroExtra,
  toolbar,
}: ListingPageProps) {
  return (
    <div data-testid="listing-page">
      <PageHero
        crumbs={breadcrumbs}
        heading={heading}
        headingCls={/^[A-Z]{6}$/.test(heading) ? giantCls : h1Cls}
        intro={intro?.trim() || fallbackIntro(heading)}
        aside={layout === "grid" && heroExtra}
      >
        {layout === "ranked" && <div className="mt-6">{heroExtra}</div>}
      </PageHero>
      <div className={`${wrapCls} pt-[clamp(1.75rem,3.4vw,3rem)] ${endCls}`}>
        {toolbar}
        <div
          className={toolbar ? "mt-6" : ""}
          data-testid="listing-body"
          aria-busy={state === "loading"}
        >
          {state === "loading" && (
            <div className={gridCls} data-testid="listing-skeleton">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i}>
                  <Skeleton className="aspect-square w-full rounded-2xl" />
                  <Skeleton className="mt-4 h-5 w-3/4" />
                  <Skeleton className="mt-2 h-4 w-1/2" />
                  <Skeleton className="mt-5 h-11 w-full rounded-lg" />
                </div>
              ))}
              <span className="sr-only" role="status">
                Loading EAs
              </span>
            </div>
          )}

          {state === "error" && (
            <div
              role="alert"
              data-testid="listing-error"
              className="rounded-2xl bg-card p-[clamp(1.75rem,4vw,3.25rem)]"
            >
              <h2 className={h2Cls}>Something went wrong</h2>
              <p className="mt-3 text-lg text-muted-foreground">
                We could not load these EAs. Check your connection and try again.
              </p>
              <button type="button" className={`mt-6 ${btnPrimary}`} onClick={onRetry}>
                Try again
              </button>
            </div>
          )}

          {state === "ready" && products.length === 0 && (
            <div
              data-testid="listing-empty"
              className="rounded-2xl bg-card p-[clamp(1.75rem,4vw,3.25rem)]"
            >
              <h2 className={h2Cls}>No tools here yet</h2>
              <p className="mt-3 text-lg text-muted-foreground">
                {toolbar
                  ? "Nothing matches that search. Change a filter, or see every tool again."
                  : "Nothing has been published in this section so far."}
              </p>
              <Link to="/tools" className={`mt-6 ${btnSoft}`}>
                See all tools
              </Link>
            </div>
          )}

          {state === "ready" && products.length > 0 && (
            <Products products={products} rankings={rankings} layout={layout} />
          )}
        </div>

        {state === "ready" && products.length > 0 && pagination && pagination.lastPage > 1 && (
          <Pagination className="mt-14" data-testid="listing-pagination">
            <PaginationContent className="flex-wrap justify-center">
              {pagination.currentPage > 1 && (
                <PaginationItem>
                  <PaginationPrevious href={pagination.buildHref(pagination.currentPage - 1)} />
                </PaginationItem>
              )}
              {pageWindow(pagination.currentPage, pagination.lastPage).map((n, i) => (
                <PaginationItem key={n ?? `gap-${i}`}>
                  {n === null ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      href={pagination.buildHref(n)}
                      isActive={n === pagination.currentPage}
                      aria-label={`Page ${n}`}
                      className="h-11 w-11"
                    >
                      {n}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              {pagination.currentPage < pagination.lastPage && (
                <PaginationItem>
                  <PaginationNext href={pagination.buildHref(pagination.currentPage + 1)} />
                </PaginationItem>
              )}
            </PaginationContent>
          </Pagination>
        )}
      </div>
      {layout === "ranked" ? (
        <ClosingBand title="Compare every tool">
          <Link to="/tools" className={mintButton}>
            See all tools
          </Link>
        </ClosingBand>
      ) : (
        <ClosingBand title="Not sure? Start with the ranking">
          <Link to="/live-signal-ea" search={{ sort: undefined }} className={mintButton}>
            See the ranking
          </Link>
        </ClosingBand>
      )}
    </div>
  );
}
