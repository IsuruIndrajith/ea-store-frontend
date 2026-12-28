import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Figures } from "@/components/PageParts";
import { RiskWarning } from "@/components/RiskWarning";
import { FIGURES, RANK_SORTS, sortRanked, type RankedTool, type RankSort } from "@/lib/home";
import { shortDate } from "@/lib/format";
import { focusRing } from "./focus";
import { Art, ChoiceButtons, h2Cls, PriceAndBuy, sectionCls, ToolLink, wrapCls } from "./shared";

export function HomeRanking({ ranked }: { ranked: RankedTool[] }) {
  const [sort, setSort] = useState<RankSort>("Score");
  if (ranked.length === 0) return null;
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
        <div className="mt-6">
          <ChoiceButtons
            label="Sort the ranking"
            options={RANK_SORTS}
            value={sort}
            onChange={setSort}
          />
        </div>
        <RiskWarning className="mt-5" />
        <ol className="mt-4 flex flex-col gap-2.5">
          {sortRanked(ranked, sort).map((r) => (
            <li
              key={r.product.slug}
              data-testid="home-ranking-row"
              className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-2xl bg-card px-4 py-4 lg:px-6"
            >
              <div className="flex min-w-0 flex-[1_1_min(300px,100%)] items-center gap-4">
                <span className="w-9 shrink-0 font-display text-[46px] font-bold leading-none tracking-[-0.04em]">
                  {r.rank}
                </span>
                <Art src={r.product.thumbnail_url} className="w-[76px] rounded-xl" />
                <div className="min-w-0">
                  <h3 className="text-xl font-semibold leading-tight">
                    <ToolLink slug={r.product.slug}>{r.product.name}</ToolLink>
                  </h3>
                  {r.score != null && (
                    <p className="mt-1 text-[15px] leading-snug text-muted-foreground">
                      Score {Math.round(r.score)} out of 100
                    </p>
                  )}
                </div>
              </div>
              <Figures r={r} className="flex-[1.6_1_min(470px,100%)]" />
              {r.tool && <PriceAndBuy tool={r.tool} className="flex-[1_1_230px]" />}
            </li>
          ))}
        </ol>
        <dl className="mt-7 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">
          {FIGURES.map((f) => (
            <div key={f.label}>
              <dt className="font-semibold">{f.label}</dt>
              <dd className="mt-1 text-pretty text-[15px] leading-snug text-muted-foreground">
                {f.meaning}
              </dd>
            </div>
          ))}
        </dl>
        {open > 0 && (
          <p className="mt-6 max-w-[46em] text-pretty text-[17px]">
            {open === 1 ? "Place 10 is" : `Places ${ranked.length + 1} to 10 are`} open. An EA joins
            the list only when it has a live signal we can score.
          </p>
        )}
        <p className="mt-3 text-sm text-muted-foreground">
          Source: MQL5 signal data
          {updated && `, updated ${shortDate(updated)}`}. n/a means the figure is not known yet.{" "}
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
