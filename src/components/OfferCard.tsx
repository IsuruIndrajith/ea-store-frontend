import { Link } from "@tanstack/react-router";
import { h2Cls } from "@/components/home/shared";
import { btnPrimary, leadCls } from "@/components/PageParts";
import { ProductArt } from "@/components/ProductCard";

export type OfferType = "membership" | "bundle";

export interface OfferListItem {
  slug: string;
  type: OfferType;
  name: string;
  short_description: string | null;
  image_url: string | null;
  price: number | null;
  buy_url: string | null;
  item_count: number;
}

export const OFFER_BASE: Record<OfferType, string> = {
  membership: "/memberships",
  bundle: "/ea-bundles",
};

/** "$49.00". No billing period, no old price (spec P2.6). */
export const formatOfferPrice = (price: number) => `$${price.toFixed(2)}`;

/** One membership or bundle in the list. Deliberately has no Buy button. */
export function OfferCard({ offer }: { offer: OfferListItem }) {
  return (
    <article
      data-testid="offer-card"
      className="grid items-center gap-x-[clamp(2rem,5vw,5rem)] gap-y-6 rounded-[20px] bg-card p-[clamp(1.4rem,3vw,2.75rem)] md:grid-cols-[minmax(0,340px)_1fr]"
    >
      <ProductArt src={offer.image_url} name={offer.name} alt={offer.name} />
      <div className="min-w-0">
        <h2 className={h2Cls}>{offer.name}</h2>
        {offer.short_description && (
          <p className={`mt-2.5 ${leadCls}`}>{offer.short_description}</p>
        )}
        {offer.item_count > 0 && (
          <p data-testid="offer-item-count" className="mt-3 font-medium">
            {offer.item_count === 1 ? "Includes 1 EA" : `Includes ${offer.item_count} EAs`}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3.5">
          {offer.price !== null && (
            <p
              data-testid="offer-price"
              className="font-display text-[44px] font-semibold leading-none"
            >
              {formatOfferPrice(offer.price)}
            </p>
          )}
          <Link
            to={offer.type === "bundle" ? "/ea-bundles/$slug" : "/memberships/$slug"}
            params={{ slug: offer.slug }}
            aria-label={`See what is inside: ${offer.name}`}
            className={btnPrimary}
          >
            See what is inside
          </Link>
        </div>
      </div>
    </article>
  );
}
