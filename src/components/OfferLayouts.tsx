import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { BuyButton } from "@/components/BuyButton";
import { RiskWarning } from "@/components/RiskWarning";
import {
  OfferCard,
  formatOfferPrice,
  type OfferListItem,
  type OfferType,
} from "@/components/OfferCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export interface OfferCrumb {
  label: string;
  href?: string;
}

export interface OfferItem {
  position: number;
  product: {
    slug: string;
    name: string;
    platform: string | null;
    thumbnail_url: string | null;
    rating: number | null;
  };
}

export interface OfferDetail extends OfferListItem {
  long_description: string | null;
  meta_title: string | null;
  meta_description: string | null;
  items: OfferItem[];
}

function Crumbs({ items }: { items: OfferCrumb[] }) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={`${c.label}-${i}`}>
              <BreadcrumbItem>
                {last ? (
                  <BreadcrumbPage>{c.label}</BreadcrumbPage>
                ) : c.href ? (
                  <BreadcrumbLink asChild>
                    <Link to={c.href as "/"}>{c.label}</Link>
                  </BreadcrumbLink>
                ) : (
                  <span>{c.label}</span>
                )}
              </BreadcrumbItem>
              {!last && <BreadcrumbSeparator />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

const EMPTY_TEXT: Record<OfferType, string> = {
  membership: "No memberships yet",
  bundle: "No bundles yet",
};

export interface OfferListLayoutProps {
  type: OfferType;
  heading: string;
  intro: string;
  breadcrumbs: OfferCrumb[];
  offers: OfferListItem[];
  state?: "ready" | "loading" | "error";
  errorMessage?: string;
  onRetry?: () => void;
}

/** List page body. No pagination: spec requires it only above 24 items. */
export function OfferListLayout({
  type,
  heading,
  intro,
  breadcrumbs,
  offers,
  state = "ready",
  errorMessage = "We could not load this list. Check your connection and try again.",
  onRetry,
}: OfferListLayoutProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12" data-testid="offer-list-page">
      <Crumbs items={breadcrumbs} />
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{heading}</h1>
      <p className="mt-3 max-w-3xl text-muted-foreground">{intro}</p>
      <div className="mt-8" aria-busy={state === "loading"}>
        {state === "loading" && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="offer-skeleton">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="rounded-2xl border border-border/60 bg-card p-3">
                <Skeleton className="aspect-square w-full rounded-xl" />
                <Skeleton className="mt-4 h-5 w-3/4" />
                <Skeleton className="mt-2 h-4 w-1/2" />
                <Skeleton className="mt-6 h-11 w-full rounded-full" />
              </div>
            ))}
            <span className="sr-only" role="status">
              Loading
            </span>
          </div>
        )}
        {state === "error" && (
          <div
            role="alert"
            data-testid="offer-error"
            className="rounded-2xl border border-border/60 bg-card p-8 text-center"
          >
            <p className="font-semibold">Something went wrong</p>
            <p className="mt-1 text-sm text-muted-foreground">{errorMessage}</p>
            <Button type="button" className="mt-4 min-h-[44px]" onClick={onRetry}>
              Try again
            </Button>
          </div>
        )}
        {state === "ready" && offers.length === 0 && (
          <div
            data-testid="offer-empty"
            className="rounded-2xl border border-border/60 bg-card p-8 text-center"
          >
            <p className="font-semibold">{EMPTY_TEXT[type]}</p>
          </div>
        )}
        {state === "ready" && offers.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" data-testid="offer-grid">
            {offers.map((o) => (
              <OfferCard key={o.slug} offer={o} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Detail page body. Buy block sits right after the title so button + risk warning share one viewport. */
export function OfferDetailLayout({
  offer,
  breadcrumbs,
}: {
  offer: OfferDetail;
  breadcrumbs: OfferCrumb[];
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12" data-testid="offer-detail-page">
      <Crumbs items={breadcrumbs} />
      <div className="mt-4 grid gap-8 md:grid-cols-2">
        {offer.image_url && (
          <img
            src={offer.image_url}
            alt={offer.name}
            width={640}
            height={640}
            className="aspect-square w-full rounded-2xl border border-border/60 object-cover"
          />
        )}
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">{offer.name}</h1>
          {offer.short_description && (
            <p className="mt-3 text-muted-foreground">{offer.short_description}</p>
          )}
          {offer.price !== null && (
            <p data-testid="offer-price" className="mt-4 text-3xl font-bold">
              {formatOfferPrice(offer.price)}
            </p>
          )}
          <div data-testid="offer-buy-block" className="mt-4">
            <BuyButton buyUrl={offer.buy_url} eaName={offer.name} variant="primary" />
            {/* BuyButton shows the warning only with a live link; keep it visible when unavailable too. */}
            {!offer.buy_url && <RiskWarning className="mt-1" />}
          </div>
        </div>
      </div>

      {offer.long_description?.trim() && (
        <div className="mt-10 max-w-3xl space-y-4 text-foreground/90 [&_ul]:list-disc [&_ul]:ml-5 [&_ol]:list-decimal [&_ol]:ml-5 [&_h2]:text-xl [&_h2]:font-bold [&_h3]:font-semibold">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{offer.long_description}</ReactMarkdown>
        </div>
      )}

      {offer.items.length > 0 && (
        <section className="mt-10" aria-labelledby="included-h">
          <h2 id="included-h" className="text-2xl font-bold">
            What&apos;s included
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="offer-items">
            {offer.items.map(({ position, product: p }) => (
              <li key={`${position}-${p.slug}`}>
                <Link
                  to={`/product/${p.slug}` as "/"}
                  className="flex min-h-[44px] items-center gap-3 rounded-xl border border-border/60 bg-card p-3 transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {p.thumbnail_url && (
                    <img
                      src={p.thumbnail_url}
                      alt=""
                      width={56}
                      height={56}
                      loading="lazy"
                      className="h-14 w-14 rounded-lg object-cover"
                    />
                  )}
                  <span>
                    <span className="block font-semibold">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {[p.platform, p.rating !== null ? `Rating ${p.rating.toFixed(1)}` : null]
                        .filter(Boolean)
                        .join(" / ")}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
