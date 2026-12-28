import { useState } from "react";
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
import { IncludedEasSection } from "@/components/IncludedEasSection";
import { PlanSelector, type OfferPlan } from "@/components/PlanSelector";
import { h2Cls, sectionCls, wrapCls } from "@/components/home/shared";
import {
  btnPrimary,
  ClosingBand,
  endCls,
  leadCls,
  mintButton,
  PageHero,
  type Crumb,
} from "@/components/PageParts";
import { Skeleton } from "@/components/ui/skeleton";

export type OfferCrumb = Crumb;

export interface OfferItem {
  position: number;
  product: {
    slug: string;
    name: string;
    platform: string | null;
    thumbnail_url: string | null;
    rating: number | null;
    short_description?: string | null;
    verdict?: string | null;
    price?: number | null;
  };
}

export interface OfferDetail extends OfferListItem {
  long_description: string | null;
  meta_title: string | null;
  meta_description: string | null;
  items: OfferItem[];
  plans?: OfferPlan[];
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
  onRetry,
}: OfferListLayoutProps) {
  return (
    <div data-testid="offer-list-page">
      <PageHero crumbs={breadcrumbs} heading={heading} intro={intro} />
      <div
        className={`${wrapCls} ${endCls} pt-[clamp(2.25rem,4.4vw,4rem)]`}
        aria-busy={state === "loading"}
      >
        {state === "loading" && (
          <div className="flex flex-col gap-3.5" data-testid="offer-skeleton">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-[380px] w-full rounded-[20px]" />
            ))}
            <span className="sr-only" role="status">
              Loading
            </span>
          </div>
        )}
        {state === "error" && (
          <div role="alert" data-testid="offer-error" className={panelCls}>
            <h2 className={h2Cls}>Something went wrong</h2>
            <p className={`mt-3 ${leadCls}`}>
              We could not load this list. Check your connection and try again.
            </p>
            <button type="button" className={`mt-6 ${btnPrimary}`} onClick={onRetry}>
              Try again
            </button>
          </div>
        )}
        {state === "ready" && offers.length === 0 && (
          <div data-testid="offer-empty" className={panelCls}>
            <h2 className={h2Cls}>{EMPTY_TEXT[type]}</h2>
          </div>
        )}
        {state === "ready" && offers.length > 0 && (
          <>
            <RiskWarning className="mb-5" />
            <div className="flex flex-col gap-3.5" data-testid="offer-grid">
              {offers.map((o) => (
                <OfferCard key={o.slug} offer={o} />
              ))}
            </div>
          </>
        )}
      </div>
      <ClosingBand title="Only need one EA?">
        <Link to="/tools" className={mintButton}>
          See all tools
        </Link>
      </ClosingBand>
    </div>
  );
}

const panelCls = "rounded-2xl bg-card p-[clamp(1.75rem,4vw,3.25rem)]";

/** Detail page body. The buy block is in the title band so button + risk warning share one viewport. */
export function OfferDetailLayout({
  offer,
  breadcrumbs,
}: {
  offer: OfferDetail;
  breadcrumbs: OfferCrumb[];
}) {
  const plans = offer.plans ?? [];
  const [sel, setSel] = useState(0);
  const plan = plans[sel];
  const buyUrl = plans.length > 0 ? (plan?.buy_url ?? null) : offer.buy_url;
  const price = plan?.price ?? offer.price;
  return (
    <div className={endCls} data-testid="offer-detail-page">
      <PageHero
        crumbs={breadcrumbs}
        heading={offer.name}
        intro={offer.short_description}
        aside={
          <div
            data-testid="offer-buy-block"
            className="min-w-0 flex-[1_1_min(380px,100%)] self-center rounded-[20px] bg-background p-[clamp(1.25rem,2.6vw,2.1rem)] lg:max-w-[520px]"
          >
            {price !== null && (
              <p
                data-testid="offer-price"
                className="font-display text-[44px] font-semibold leading-none"
              >
                {formatOfferPrice(price)}
              </p>
            )}
            <PlanSelector plans={plans} selected={sel} onChange={setSel} />
            <BuyButton buyUrl={buyUrl} eaName={offer.name} variant="primary" className="mt-4" />
            {/* BuyButton shows the warning only with a live link; keep it visible when unavailable too. */}
            {!buyUrl && <RiskWarning className="mt-3" />}
          </div>
        }
      >
        {offer.image_url && (
          <img
            src={offer.image_url}
            alt={offer.name}
            className="mt-7 aspect-square w-full max-w-[360px] rounded-3xl object-cover"
          />
        )}
      </PageHero>

      {offer.long_description?.trim() && (
        <div
          className={`${wrapCls} ${sectionCls} space-y-4 text-[17px] leading-relaxed [&>*]:max-w-[46rem] [&_h2]:font-display [&_h2]:text-3xl [&_h2]:font-semibold [&_h3]:text-xl [&_h3]:font-semibold [&_ol]:ml-5 [&_ol]:list-decimal [&_ul]:ml-5 [&_ul]:list-disc`}
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{offer.long_description}</ReactMarkdown>
        </div>
      )}

      <IncludedEasSection
        type={offer.type}
        eas={offer.items.map(({ product: p }) => ({
          ...p,
          short_description: p.short_description ?? null,
          verdict: p.verdict ?? null,
          price: p.price ?? null,
        }))}
      />
    </div>
  );
}
