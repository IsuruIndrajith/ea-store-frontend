import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { RiskWarning } from "@/components/RiskWarning";
import { RANK_SORTS, shortPct, sortRanked, type RankedTool, type RankSort } from "@/lib/home";
import { focusRing } from "./focus";
import { Art, ChoiceButtons, h2Cls, PriceAndBuy, sectionCls, ToolLink, wrapCls } from "./shared";

function Bars({ r, max }: { r: RankedTool; max: number }) {
  // 60% leaves room for the number next to the longest bar.
  const width = (v: number | null) => `${(Math.max(0, v ?? 0) / max) * 60}%`;
  const drop = shortPct(r.max_drawdown_pct);
  const gain = shortPct(r.monthly_gain_pct);
  return (
    <div
      role="img"
      aria-label={`Largest drop ${drop}. Average gain per month ${gain}.`}
      className="grid flex-[1.3_1_min(330px,100%)] grid-cols-2 gap-1 text-[17px] font-semibold leading-none"
    >
      <div className="flex items-center justify-end gap-2.5">
        <span>{drop}</span>
        <span
          className="h-[30px] shrink-0 rounded-l-[5px] bg-loss"
          style={{ width: width(r.max_drawdown_pct) }}
        />
      </div>
      <div className="flex items-center gap-2.5">
        <span
          className="h-[30px] shrink-0 rounded-r-[5px] bg-primary"
          style={{ width: width(r.monthly_gain_pct) }}
        />
        <span>{gain}</span>
      </div>
    </div>
  );
}

export function HomeRanking({ ranked }: { ranked: RankedTool[] }) {
  const [sort, setSort] = useState<RankSort>("Score");
  if (ranked.length === 0) return null;
  const max = Math.max(
    1,
    ...ranked.flatMap((r) => [r.max_drawdown_pct ?? 0, r.monthly_gain_pct ?? 0]),
  );
  const updated = ranked
    .map((r) => r.stats_updated_at)
    .filter((d): d is string => d != null)
    .sort()
    .at(-1);
  const open = 10 - ranked.length;
  return (
    <section id="ranking" data-testid="home-ranking" className={sectionCls}>
      <div className={wrapCls}>
        <h2 className={h2Cls}>What they made, and what they risked</h2>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <ChoiceButtons
            label="Sort the ranking"
            options={RANK_SORTS}
            value={sort}
            onChange={setSort}
          />
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <span className="size-3.5 rounded-[3px] bg-loss" />
              Largest drop
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="size-3.5 rounded-[3px] bg-primary" />
              Average gain per month
            </span>
          </p>
        </div>
        <RiskWarning className="mt-5" />
        <ol className="mt-4 flex flex-col gap-2.5">
          {sortRanked(ranked, sort).map((r) => (
            <li
              key={r.product.slug}
              data-testid="home-ranking-row"
              className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl bg-card px-4 py-4 lg:px-6"
            >
              <div className="flex min-w-0 flex-[1_1_min(350px,100%)] items-center gap-4">
                <span className="w-9 shrink-0 font-display text-[46px] font-bold leading-none tracking-[-0.04em]">
                  {r.rank}
                </span>
                <Art src={r.product.thumbnail_url} className="w-[76px] rounded-xl" />
                <div className="min-w-0">
                  <h3 className="text-xl font-semibold leading-tight">
                    <ToolLink slug={r.product.slug}>{r.product.name}</ToolLink>
                  </h3>
                  <p className="mt-1 text-[15px] leading-snug text-muted-foreground">
                    {[
                      r.score != null && `Score ${Math.round(r.score)}`,
                      r.weeks != null && `live ${Math.round(r.weeks)} weeks`,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              </div>
              <Bars r={r} max={max} />
              {r.tool && <PriceAndBuy tool={r.tool} className="flex-[1_1_230px]" />}
            </li>
          ))}
        </ol>
        {open > 0 && (
          <p className="mt-6 max-w-[46em] text-pretty text-[17px]">
            {open === 1 ? "Place 10 is" : `Places ${ranked.length + 1} to 10 are`} open. An EA joins
            the list only when it has a live signal we can score.
          </p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          Source: MQL5 signal data
          {updated &&
            `, updated ${new Date(updated).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}`}
          . Both bars use the same scale.{" "}
          <Link
            to="/live-signal-ea"
            search={{ sort: undefined }}
            className={`font-medium text-primary underline underline-offset-4 ${focusRing}`}
          >
            See the full live signal ranking
          </Link>
        </p>
      </div>
    </section>
  );
}
