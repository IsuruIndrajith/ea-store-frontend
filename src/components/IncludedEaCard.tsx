import { Link } from "@tanstack/react-router";
import { focusRing } from "@/components/home/focus";
import { formatOfferPrice } from "@/components/OfferCard";
import { ProductArt } from "@/components/ProductCard";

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
      className={`group flex h-full flex-col rounded-2xl ${focusRing}`}
    >
      {ea.thumbnail_url ? (
        <ProductArt src={ea.thumbnail_url} name={ea.name} />
      ) : (
        <span data-testid="included-ea-placeholder">
          <ProductArt src={null} name={ea.name} />
        </span>
      )}
      <span className="mt-3.5 block font-display text-[19px] font-semibold leading-tight transition-colors [overflow-wrap:anywhere] group-hover:text-primary">
        {ea.name}
      </span>
      {ea.platform && (
        <span className="mt-1 block text-[15px] text-muted-foreground">{ea.platform}</span>
      )}
      {ea.short_description && (
        <p className="mt-2 line-clamp-3 text-muted-foreground">{ea.short_description}</p>
      )}
      {ea.verdict && (
        <p className="mt-2 line-clamp-2">
          <span className="font-medium">Verdict:</span> {ea.verdict}
        </p>
      )}
      {ea.price !== null && (
        <p
          data-testid="included-ea-price"
          className="mt-auto pt-3 font-display text-xl font-semibold"
        >
          {formatOfferPrice(ea.price)}
        </p>
      )}
    </Link>
  );
}
