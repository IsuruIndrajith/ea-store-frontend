import { Link } from "@tanstack/react-router";
import { formatOfferPrice } from "@/components/OfferCard";

export interface IncludedEa {
  slug: string;
  name: string;
  platform: string | null;
  thumbnail_url: string | null;
  rating?: number | null;
  short_description: string | null;
  verdict: string | null;
  price: number | null;
}

/** One included EA. Whole card is the link (>= 44px). Price is one number, never struck through. */
export function IncludedEaCard({ ea }: { ea: IncludedEa }) {
  return (
    <Link
      to={`/product/${ea.slug}` as "/"}
      data-testid="included-ea-card"
      className="flex h-full min-h-[44px] flex-col gap-3 rounded-xl border border-border/60 bg-card p-3 transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center gap-3">
        {ea.thumbnail_url ? (
          <img
            src={ea.thumbnail_url}
            alt=""
            width={56}
            height={56}
            loading="lazy"
            className="h-14 w-14 shrink-0 rounded-lg object-cover"
          />
        ) : (
          <div
            data-testid="included-ea-placeholder"
            aria-hidden="true"
            className="h-14 w-14 shrink-0 rounded-lg bg-muted"
          />
        )}
        <div className="min-w-0">
          <span className="block font-semibold break-words">{ea.name}</span>
          {ea.platform && (
            <span className="block text-xs text-muted-foreground">{ea.platform}</span>
          )}
        </div>
      </div>
      {ea.short_description && (
        <p className="line-clamp-3 text-sm text-muted-foreground">{ea.short_description}</p>
      )}
      {ea.verdict && (
        <p className="line-clamp-2 text-sm">
          <span className="font-medium">Verdict:</span> {ea.verdict}
        </p>
      )}
      {ea.price !== null && (
        <p data-testid="included-ea-price" className="mt-auto font-bold">
          {formatOfferPrice(ea.price)}
        </p>
      )}
    </Link>
  );
}
