import { Link } from "@tanstack/react-router";
import { Star, TrendingUp } from "lucide-react";
import type { Product } from "@/data/products";
import { discount, money } from "@/lib/api";
import { BuyButton } from "@/components/BuyButton";
import { trackBuyClick } from "@/lib/trackBuyClick";

export function ProductArt({
  p,
  large = false,
  showDiscount = false,
}: {
  p: Product;
  large?: boolean;
  showDiscount?: boolean;
}) {
  // Platform and discount share one column so they never overlap.
  const badges = (pill: string) => (
    <div className="flex flex-col items-start gap-1.5">
      <span
        className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur ${pill}`}
      >
        {p.platform}
      </span>
      {showDiscount && discount(p) > 0 && (
        <span className="w-fit rounded-full bg-destructive px-2.5 py-0.5 text-xs font-bold text-destructive-foreground">
          -{discount(p)}%
        </span>
      )}
    </div>
  );

  if (p.thumbnail_url) {
    return (
      <div className="relative aspect-square overflow-hidden rounded-xl">
        <img
          src={p.thumbnail_url}
          alt={p.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-3 top-3">{badges("bg-background/70")}</div>
        {p.growth > 0 && (
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-background/70 px-2.5 py-1 text-xs font-bold text-primary backdrop-blur">
            <TrendingUp className="h-3 w-3" />
            Myfxbook gain +{p.growth}%
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className="theme-dark relative flex aspect-square flex-col justify-between overflow-hidden rounded-xl p-5 text-foreground"
      style={{
        background: `radial-gradient(circle at 30% 20%, oklch(0.45 0.14 ${p.hue}), oklch(0.14 0.05 ${p.hue}) 70%)`,
      }}
    >
      {badges("bg-background/40")}
      <div>
        <p className={`font-display font-bold leading-tight ${large ? "text-4xl" : "text-xl"}`}>
          {p.name}
        </p>
        <p className="mt-0.5 text-sm text-foreground/70">
          {p.market} · {p.version}
        </p>
      </div>
      {p.growth > 0 && (
        <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-background/40 px-2.5 py-1 text-xs font-bold text-primary backdrop-blur">
          <TrendingUp className="h-3 w-3" />
          Myfxbook gain +{p.growth}%
        </span>
      )}
    </div>
  );
}

export function ProductCard({ p }: { p: Product }) {
  return (
    <div className="group relative flex flex-col rounded-2xl border border-border/60 bg-card p-3 transition duration-200 motion-safe:hover:-translate-y-1 hover:border-primary/40 motion-safe:hover:shadow-[0_8px_32px_-8px_rgba(0,229,160,0.2)]">
      <Link to="/product/$slug" params={{ slug: p.slug }} search={{ preview_token: undefined }}>
        <ProductArt p={p} showDiscount />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-2 pt-4">
        <Link
          to="/product/$slug"
          params={{ slug: p.slug }}
          search={{ preview_token: undefined }}
          className="font-display font-semibold leading-snug hover:text-primary"
        >
          {p.name} {p.version}
        </Link>
        {p.rating > 0 && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="h-3.5 w-3.5 fill-primary text-primary" />
            {p.rating}
          </div>
        )}
        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <p className="text-xs text-muted-foreground line-through">{money(p.price)}</p>
            <p className="text-lg font-bold text-primary">{money(p.sale_price)}</p>
          </div>
          <BuyButton
            buyUrl={p.buy_url ?? null}
            eaName={p.name}
            variant="compact"
            onBeforeNavigate={() => trackBuyClick(p.slug, "listing_card")}
          />
        </div>
      </div>
    </div>
  );
}
