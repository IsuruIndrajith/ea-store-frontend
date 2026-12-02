import { Link } from "@tanstack/react-router";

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

/** Presentational card for a membership or bundle. Deliberately has no Buy button. */
export function OfferCard({ offer }: { offer: OfferListItem }) {
  return (
    <article
      data-testid="offer-card"
      className="flex flex-col rounded-2xl border border-border/60 bg-card p-3"
    >
      {offer.image_url && (
        <img
          src={offer.image_url}
          alt={offer.name}
          width={400}
          height={400}
          loading="lazy"
          className="aspect-square w-full rounded-xl object-cover"
        />
      )}
      <h2 className="mt-4 text-lg font-semibold">{offer.name}</h2>
      {offer.short_description && (
        <p className="mt-1 text-sm text-muted-foreground">{offer.short_description}</p>
      )}
      {offer.item_count > 0 && (
        <p data-testid="offer-item-count" className="mt-2 text-sm font-medium">
          {offer.item_count === 1 ? "Includes 1 EA" : `Includes ${offer.item_count} EAs`}
        </p>
      )}
      {offer.price !== null && (
        <p data-testid="offer-price" className="mt-3 text-xl font-bold">
          {formatOfferPrice(offer.price)}
        </p>
      )}
      <Link
        to={offer.type === "bundle" ? "/ea-bundles/$slug" : "/memberships/$slug"}
        params={{ slug: offer.slug }}
        className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full border border-primary px-5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        View details
      </Link>
    </article>
  );
}
