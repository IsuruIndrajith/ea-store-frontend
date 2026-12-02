import { Fragment, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { Product } from "@/data/products";
import { ProductCard } from "@/components/ProductCard";
import { fallbackIntro } from "@/lib/seo";
import { RiskWarning } from "@/components/RiskWarning";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export interface ListingCrumb {
  label: string;
  /** Omit for plain-text crumbs (group parents are not pages) and the current page. */
  href?: string;
}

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
  breadcrumbs: ListingCrumb[];
  products: Product[];
  pagination?: ListingPagination;
  /** "ready" with an empty `products` renders the empty state. */
  state?: "ready" | "loading" | "error";
  onRetry?: () => void;
  errorMessage?: string;
  /** Filter bar etc. Rendered between the intro and the body (risk warning + grid). */
  toolbar?: ReactNode;
}

/** Window of page numbers with null = ellipsis. */
function pageWindow(cur: number, last: number): (number | null)[] {
  const pages = new Set([1, last, cur - 1, cur, cur + 1].filter((n) => n >= 1 && n <= last));
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - (sorted[i - 1] ?? 0) > 1 ? [null, n] : [n]));
}

export function ListingPage({
  heading,
  intro,
  breadcrumbs,
  products,
  pagination,
  state = "ready",
  onRetry,
  toolbar,
  errorMessage = "We could not load these EAs. Check your connection and try again.",
}: ListingPageProps) {
  const text = intro?.trim() || fallbackIntro(heading);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12" data-testid="listing-page">
      <Breadcrumb>
        <BreadcrumbList>
          {breadcrumbs.map((c, i) => {
            const isLast = i === breadcrumbs.length - 1;
            return (
              <Fragment key={`${c.label}-${i}`}>
                <BreadcrumbItem>
                  {isLast ? (
                    <BreadcrumbPage>{c.label}</BreadcrumbPage>
                  ) : c.href ? (
                    <BreadcrumbLink asChild>
                      <Link to={c.href as "/"}>{c.label}</Link>
                    </BreadcrumbLink>
                  ) : (
                    <span>{c.label}</span>
                  )}
                </BreadcrumbItem>
                {!isLast && <BreadcrumbSeparator />}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>

      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{heading}</h1>
      <p className="mt-3 max-w-3xl text-muted-foreground">{text}</p>

      {toolbar && <div className="mt-6">{toolbar}</div>}

      <div className="mt-8" data-testid="listing-body" aria-busy={state === "loading"}>
        {state === "loading" && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" data-testid="listing-skeleton">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="rounded-2xl border border-border/60 bg-card p-3">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="mt-4 h-5 w-3/4" />
                <Skeleton className="mt-2 h-4 w-1/2" />
                <Skeleton className="mt-6 h-11 w-full rounded-full" />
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
            className="rounded-2xl border border-border/60 bg-card p-8 text-center"
          >
            <p className="font-semibold">Something went wrong</p>
            <p className="mt-1 text-sm text-muted-foreground">{errorMessage}</p>
            <Button type="button" className="mt-4 min-h-[44px]" onClick={onRetry}>
              Try again
            </Button>
          </div>
        )}

        {state === "ready" && products.length === 0 && (
          <div
            data-testid="listing-empty"
            className="rounded-2xl border border-border/60 bg-card p-8 text-center"
          >
            <p className="font-semibold">No EAs here yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Nothing has been published in this section so far.
            </p>
            <Link
              to={"/tools" as "/"}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-full border border-primary px-5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Browse All Tools
            </Link>
          </div>
        )}

        {state === "ready" && products.length > 0 && (
          <>
            <RiskWarning className="mb-4" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4" data-testid="listing-grid">
              {products.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          </>
        )}
      </div>

      {state === "ready" && products.length > 0 && pagination && pagination.lastPage > 1 && (
        <Pagination className="mt-8" data-testid="listing-pagination">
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
  );
}
