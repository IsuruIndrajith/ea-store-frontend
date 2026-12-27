import { Link } from "@tanstack/react-router";
import type { Product, SignalRow } from "@/lib/api";
import { BuyButton } from "@/components/BuyButton";
import { DropGainBars } from "@/components/PageParts";
import { focusRing } from "@/components/home/focus";
import { Art, Price, PriceAndBuy, ToolLink } from "@/components/home/shared";
import { shortPct, toHomeTool, type HomeTool } from "@/lib/home";
import { trackBuyClick } from "@/lib/trackBuyClick";
import { cn } from "@/lib/utils";

/** Square art; a tool without a picture gets its name on a plain tile. Padding only affects the tile. */
export function ProductArt({
  src,
  name,
  alt = "",
  className,
}: {
  src: string | null | undefined;
  name: string;
  alt?: string;
  className?: string;
}) {
  return src ? (
    <img
      src={src}
      alt={alt}
      className={cn("aspect-square w-full rounded-2xl object-cover", className, "p-0")}
    />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        "flex aspect-square w-full items-end overflow-hidden rounded-2xl bg-step p-5 font-display text-[clamp(1.35rem,2.2vw,1.9rem)] font-semibold leading-tight tracking-[-0.03em] text-white [overflow-wrap:anywhere]",
        className,
      )}
    >
      {name}
    </span>
  );
}

function ThinBar({ value, max, color }: { value: number | null; max: number; color: string }) {
  return (
    <>
      <span>{shortPct(value)}</span>
      <span
        className={`h-3 rounded-[3px] ${color}`}
        style={{ width: `${(Math.max(0, value ?? 0) / max) * 100}%` }}
      />
    </>
  );
}

/** What the live signal says: drop and gain, or that there is none. */
function Result({ p, live, max }: { p: Product; live: SignalRow | undefined; max: number }) {
  if (live)
    return (
      <div
        role="img"
        aria-label={`Largest drop ${shortPct(live.max_drawdown_pct)}. Average gain per month ${shortPct(live.monthly_gain_pct)}.`}
        className="grid grid-cols-[46px_1fr] items-center gap-x-2 gap-y-1 text-sm font-semibold leading-none"
      >
        <ThinBar value={live.max_drawdown_pct} max={max} color="bg-loss" />
        <ThinBar value={live.monthly_gain_pct} max={max} color="bg-primary" />
      </div>
    );
  return (
    <p className="text-sm text-muted-foreground">
      {p.growth > 0
        ? `Myfxbook gain +${p.growth}%, largest drop ${p.drawdown}%`
        : "No scored live signal yet"}
    </p>
  );
}

/** Shop grid. */
export function ProductCard({
  p,
  live,
  max = 1,
  showResult = false,
}: {
  p: Product;
  live?: SignalRow | undefined;
  max?: number;
  /** False while the ranking is unknown, so a card never says "no signal" by mistake. */
  showResult?: boolean;
}) {
  const tool = toHomeTool(p);
  return (
    <li className="flex min-w-0 flex-col" data-testid="product-card">
      <Link
        to="/product/$slug"
        params={{ slug: p.slug }}
        search={{ preview_token: undefined }}
        className={`group rounded-2xl ${focusRing}`}
      >
        <ProductArt src={p.thumbnail_url} name={p.name} />
        <span className="mt-3.5 block font-display text-lg font-semibold leading-tight transition-colors group-hover:text-primary sm:text-[19px]">
          {p.name}
        </span>
      </Link>
      <p className="mt-1 text-[15px] leading-snug text-muted-foreground">{tool.line}</p>
      {p.rating > 0 && <p className="mt-1 text-[15px]">Rated {p.rating} out of 5</p>}
      {showResult && (
        <div className="mt-3 min-h-7">
          <Result p={p} live={live} max={max} />
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 pt-3.5">
        <Price tool={tool} />
        <BuyButton
          buyUrl={tool.buyUrl}
          eaName={p.name}
          variant="soft"
          className="w-full sm:w-auto"
          onBeforeNavigate={() => trackBuyClick(p.slug, "listing_card")}
        />
      </div>
    </li>
  );
}

/** Wide list item with small art: "More tools", "Compare it with". */
export function ProductRow({ tool, note }: { tool: HomeTool; note?: string | undefined }) {
  return (
    <li className="flex min-w-0 items-center gap-4 sm:gap-5" data-testid="product-card">
      <Art src={tool.image} className="w-[clamp(6rem,10vw,8.25rem)]" />
      <div className="min-w-0 flex-1">
        <h3 className="text-xl font-semibold leading-tight">
          <ToolLink slug={tool.slug}>{tool.name}</ToolLink>
        </h3>
        <p className="mb-3 mt-1 text-[15px] leading-snug text-muted-foreground">
          {note ?? tool.line}
        </p>
        <PriceAndBuy tool={tool} className="flex-wrap gap-y-2.5" />
      </div>
    </li>
  );
}

/** Ranked list item: place, tool, drop and gain, price. */
export function RankedProductRow({ p, live, max }: { p: Product; live: SignalRow; max: number }) {
  return (
    <li
      data-testid="product-card"
      className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl bg-card px-4 py-4 lg:px-6"
    >
      <div className="flex min-w-0 flex-[1_1_min(350px,100%)] items-center gap-4">
        <span className="min-w-9 shrink-0 font-display text-[46px] font-bold leading-none tracking-[-0.04em]">
          {live.rank}
        </span>
        <Art src={p.thumbnail_url ?? null} className="w-[76px] rounded-xl" />
        <div className="min-w-0">
          <h3 className="text-xl font-semibold leading-tight">
            <ToolLink slug={p.slug}>{p.name}</ToolLink>
          </h3>
          <p className="mt-1 text-[15px] leading-snug text-muted-foreground">
            {[
              live.score != null && `Score ${Math.round(live.score)}`,
              live.weeks != null && `live ${Math.round(live.weeks)} weeks`,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
        </div>
      </div>
      <DropGainBars r={live} max={max} className="flex-[1.3_1_min(330px,100%)]" />
      <PriceAndBuy tool={toHomeTool(p)} className="flex-[1_1_230px]" />
    </li>
  );
}
