import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BuyButton } from "@/components/BuyButton";
import { money } from "@/lib/api";
import type { HomeTool } from "@/lib/home";
import { trackBuyClick } from "@/lib/trackBuyClick";
import { cn } from "@/lib/utils";
import { focusRing } from "./focus";

export const h2Cls =
  "text-balance font-display text-[clamp(2.1rem,4.3vw,3.5rem)] font-semibold leading-[1.04] tracking-[-0.03em]";
export const sectionCls = "scroll-mt-20 pt-[clamp(4.75rem,9.4vw,7.75rem)] lg:scroll-mt-32";
export const wrapCls = "mx-auto max-w-7xl px-4";

/** Decorative: the tool name is always next to it. */
export function Art({ src, className = "" }: { src: string | null; className?: string }) {
  const cls = cn("aspect-square shrink-0 rounded-2xl object-cover", className);
  return src ? (
    <img src={src} alt="" loading="lazy" className={cls} />
  ) : (
    <span aria-hidden="true" className={cn("block bg-muted", cls)} />
  );
}

export function ToolLink({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <Link
      to="/product/$slug"
      params={{ slug }}
      search={{ preview_token: undefined }}
      className={`rounded-sm transition-colors hover:text-primary ${focusRing}`}
    >
      {children}
    </Link>
  );
}

export function Price({ tool, className = "" }: { tool: HomeTool; className?: string }) {
  return (
    <p className="leading-tight">
      <span className={cn("font-display text-xl font-semibold", className)}>
        {money(tool.salePrice)}
      </span>
      {tool.price > tool.salePrice && (
        <s className="ml-1.5 text-sm text-muted-foreground">{money(tool.price)}</s>
      )}
    </p>
  );
}

export function PriceAndBuy({ tool, className = "" }: { tool: HomeTool; className?: string }) {
  return (
    <div className={`flex items-center justify-between gap-4 ${className}`}>
      <Price tool={tool} />
      <BuyButton
        buyUrl={tool.buyUrl}
        eaName={tool.name}
        variant="compact"
        className="shrink-0"
        onBeforeNavigate={() => trackBuyClick(tool.slug, "listing_card")}
      />
    </div>
  );
}

export function ChoiceButtons<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={o === value}
          onClick={() => onChange(o)}
          className={`min-h-11 rounded-lg px-4 text-[15px] font-medium transition-colors ${focusRing} ${
            o === value
              ? "bg-foreground text-background"
              : "bg-secondary text-secondary-foreground hover:bg-accent hover:text-primary"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
