import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { shortPct, type RankedTool } from "@/lib/home";
import { focusRing } from "./focus";

/** Step height in px by rank; the phone view scales it with --k. */
const HEIGHTS = [430, 364, 310, 262, 214, 164, 134, 104, 74, 44];
const PLACES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

export function HomeStairs({ ranked }: { ranked: RankedTool[] }) {
  return (
    <section data-testid="home-hero" className="overflow-hidden bg-hero">
      {/* The block overlaps steps 6 to 8, so only its button takes clicks. */}
      <div className="pointer-events-none relative z-10 flex flex-col items-start gap-5 px-4 pt-8 lg:min-h-[492px] lg:w-[calc(49vw-max(1rem,(100vw-80rem)/2+1rem))] lg:translate-x-[max(1rem,calc((100vw-80rem)/2+1rem))] lg:px-0 lg:pt-12">
        <h1 className="text-balance font-display text-[clamp(2.875rem,5.4vw,4.9rem)] font-semibold leading-[0.98] tracking-[-0.042em]">
          The top 10 forex EAs, ranked by live results
        </h1>
        <p className="max-w-[27em] text-pretty text-lg text-muted-foreground">
          We score trading robots for MetaTrader on what they made, what they risked and how long
          they lasted.
        </p>
        <a
          href={ranked.length > 0 ? "#ranking" : "/tools"}
          data-testid="home-cta"
          className={`pointer-events-auto inline-flex min-h-[54px] items-center rounded-lg bg-primary px-6 text-[17px] font-semibold text-primary-foreground transition-colors hover:bg-foreground hover:text-background ${focusRing}`}
        >
          {ranked.length > 0 ? "See the ranking" : "Browse all tools"}
        </a>
      </div>

      {ranked.length > 0 && (
        <ol
          aria-label="Top 10 places"
          className="mt-9 grid grid-cols-5 items-end [--k:0.62] lg:mt-[-470px] lg:grid-cols-10 lg:[--k:1]"
        >
          {PLACES.map((place) => {
            const r = ranked[place - 1];
            const style = {
              height: `calc(${HEIGHTS[place - 1]}px * var(--k))`,
              animationDelay: `${(10 - place) * 60}ms`,
            } as CSSProperties;
            // Low steps have no room for art, and phones only show the top five.
            const low = place > 5;
            if (!r) {
              return (
                <li
                  key={place}
                  style={style}
                  className={`bg-step-open pt-2.5 text-center font-display text-2xl font-semibold leading-none text-step-open-foreground ${low ? "hidden lg:block" : ""}`}
                >
                  {place}
                  <span className="sr-only"> open place</span>
                </li>
              );
            }
            const first = place === 1;
            return (
              <li
                key={place}
                data-testid="home-step"
                style={{ animationDelay: style.animationDelay }}
                className={`motion-safe:animate-climb ${low ? "hidden lg:block" : ""}`}
              >
                <Link
                  to="/live-signal-ea/$slug"
                  params={{ slug: r.product.slug }}
                  className="-mb-2.5 block text-center transition-transform motion-safe:hover:-translate-y-2.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  {!low && r.product.thumbnail_url && (
                    <img
                      src={r.product.thumbnail_url}
                      alt=""
                      className="mx-auto mb-3.5 block aspect-square w-4/5 max-w-[116px] rounded-[16%] object-cover"
                    />
                  )}
                  <span
                    style={{ height: style.height }}
                    className={`block px-1.5 ${low ? "pt-2.5" : "pt-4"} ${first ? "bg-mint text-mint-foreground" : "bg-step text-white"}`}
                  >
                    <span
                      className={`block font-display font-bold leading-[0.9] tracking-[-0.04em] ${first ? "text-[104px]" : low ? "text-2xl" : "text-[58px]"}`}
                    >
                      {place}
                    </span>
                    {/* The visible name needs a wide screen; screen readers always get one. */}
                    <span className={low ? "sr-only" : "sr-only lg:hidden"}>{r.product.name}</span>
                    {!low && (
                      <>
                        <span className="mt-3 line-clamp-2 hidden text-[15px] font-semibold leading-tight lg:block">
                          {r.product.name.replace(/ (PRO |EA )?(MT[45]|EA)\b.*/, "")}
                        </span>
                        {r.score != null && (
                          <span className="mt-1 block text-sm">Score {Math.round(r.score)}</span>
                        )}
                        <span className="mt-1.5 hidden text-[13px] leading-snug lg:block">
                          Monthly {shortPct(r.monthly_gain_pct)}
                          <br />
                          Max DD {shortPct(r.max_drawdown_pct)}
                        </span>
                      </>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      {ranked.length === 0 && <div className="h-14" />}
    </section>
  );
}
