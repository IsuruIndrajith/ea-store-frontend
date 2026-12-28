import type { ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ListingPage } from "@/components/ListingPage";
import { chipCls, linkCls, type Crumb } from "@/components/PageParts";
import type { ProductsPage, SignalRow } from "@/lib/api";

/** Shared glue between a route loader result and the presentational ListingPage. */
export function ListingView({
  heading,
  intro,
  breadcrumbs,
  data,
  rankings,
  layout = "ranked",
  buildHref,
  heroExtra,
  toolbar,
}: {
  heading: string;
  intro: string | null;
  breadcrumbs: Crumb[];
  data: ProductsPage;
  rankings?: SignalRow[] | null | undefined;
  layout?: "grid" | "ranked";
  buildHref: (page: number) => string;
  heroExtra?: ReactNode;
  toolbar?: ReactNode;
}) {
  return (
    <ListingPage
      heading={heading}
      intro={intro}
      breadcrumbs={breadcrumbs}
      products={data.data}
      rankings={rankings}
      layout={layout}
      heroExtra={
        layout === "grid" ? (
          heroExtra
        ) : (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            {heroExtra}
            <Link to="/live-signal-ea" search={{ sort: undefined }} className={linkCls}>
              Live signal ranking
            </Link>
          </div>
        )
      }
      toolbar={toolbar}
      pagination={{ currentPage: data.meta.current_page, lastPage: data.meta.last_page, buildHref }}
    />
  );
}

/** Links to the pages next to this one: other pairs, other platforms. */
export function SiblingChips({
  label,
  items,
  current,
}: {
  label: string;
  items: { label: string; href: string }[];
  current: string;
}) {
  if (items.length < 2) return null;
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {items.map((i) => (
        <Link
          key={i.href}
          to={i.href as "/"}
          aria-current={i.href === current ? "page" : undefined}
          className={chipCls(i.href === current)}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function ListingPending({ heading = "Loading" }: { heading?: string }) {
  return (
    <ListingPage
      heading={heading}
      breadcrumbs={[{ label: "Home", href: "/" }, { label: heading }]}
      products={[]}
      state="loading"
    />
  );
}

export function ListingError({ error }: { error: Error }) {
  console.error(error);
  const router = useRouter();
  return (
    <ListingPage
      heading="Expert Advisors"
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Expert Advisors" }]}
      products={[]}
      state="error"
      onRetry={() => router.invalidate()}
    />
  );
}

/** Page number from `?page=`; anything but a positive integer means page 1. */
export const parsePage = (v: unknown): number | undefined => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 ? n : undefined;
};

/** 404 for an out-of-range page (the API answers 200 with an empty list). */
export const pageOutOfRange = (data: ProductsPage, page: number | undefined) =>
  !!page && page > 1 && page > data.meta.last_page;
