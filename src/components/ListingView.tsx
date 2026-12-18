import type { ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ListingPage, type ListingCrumb } from "@/components/ListingPage";
import type { ProductsPage } from "@/lib/api";

/** Shared glue between a route loader result and the presentational ListingPage. */
export function ListingView({
  heading,
  intro,
  breadcrumbs,
  data,
  buildHref,
  toolbar,
}: {
  heading: string;
  intro: string | null;
  breadcrumbs: ListingCrumb[];
  data: ProductsPage;
  buildHref: (page: number) => string;
  toolbar?: ReactNode;
}) {
  return (
    <ListingPage
      heading={heading}
      intro={intro}
      breadcrumbs={breadcrumbs}
      products={data.data}
      toolbar={
        <>
          {toolbar}
          <Link to="/live-signal-ea" search={{ sort: undefined }} className="text-sm text-primary hover:underline">
            Live signal rankings
          </Link>
        </>
      }
      pagination={{ currentPage: data.meta.current_page, lastPage: data.meta.last_page, buildHref }}
    />
  );
}

export function ListingPending({ heading = "Loading" }: { heading?: string }) {
  return <ListingPage heading={heading} breadcrumbs={[{ label: "Home", href: "/" }, { label: heading }]} products={[]} state="loading" />;
}

export function ListingError({ error }: { error: Error }) {
  const router = useRouter();
  return (
    <ListingPage
      heading="Expert Advisors"
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Expert Advisors" }]}
      products={[]}
      state="error"
      errorMessage={error.message}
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
