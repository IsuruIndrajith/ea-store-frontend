import { RiskWarning } from "@/components/RiskWarning";
import { CardFigures, Figures, linkCls } from "@/components/PageParts";
import { LOW_DRAWDOWN_MAX_PCT } from "@/config/home";
import { SCORE_WEIGHTS } from "@/lib/api";
import { hasFigures, lowDrawdown, shortPct, type HomeTool, type RankedTool } from "@/lib/home";
import { Art, h2Cls, PriceAndBuy, sectionCls, ToolLink, wrapCls } from "./shared";

interface ToolsProps {
  tools: HomeTool[];
  ranked: RankedTool[];
}
/** The live figures of a tool, when it has any. */
function ToolFigures({ slug, ranked }: { slug: string; ranked: RankedTool[] }) {
  const r = ranked.find((x) => x.product.slug === slug);
  return r && hasFigures(r) ? <CardFigures r={r} className="mb-3.5 max-w-[340px]" /> : null;
}

export function BestSelling({ tools, ranked }: ToolsProps) {
  if (tools.length === 0) return null;
  return (
    <section id="best-selling" data-testid="home-best-selling" className={sectionCls}>
      <div className={wrapCls}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
          <h2 className={h2Cls}>Best selling tools</h2>
          <a href="/best-selling" className={`inline-flex min-h-11 items-center ${linkCls}`}>
            See all best selling tools
          </a>
        </div>
        <RiskWarning className="mt-4" />
        <ul className="relative -mx-4 mt-8 flex snap-x gap-5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
          {tools.map((t) => (
            <li key={t.slug} className="flex w-[230px] shrink-0 snap-center flex-col lg:w-auto">
              <Art src={t.image} className="w-full" />
              <h3 className="mt-3.5 text-lg font-semibold leading-tight">
                <ToolLink slug={t.slug}>{t.name}</ToolLink>
              </h3>
              <p className="mb-3.5 mt-1 text-[15px] leading-snug text-muted-foreground">{t.line}</p>
              <ToolFigures slug={t.slug} ranked={ranked} />
              <PriceAndBuy tool={t} className="mt-auto flex-wrap" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function LowDrawdown({ ranked }: { ranked: RankedTool[] }) {
  const rows = lowDrawdown(ranked);
  if (rows.length === 0) return null;
  return (
    <section
      id="low-drawdown"
      data-testid="home-low-drawdown"
      className="theme-dark surface-deep mt-[clamp(4.75rem,9.4vw,7.75rem)] scroll-mt-20 py-[clamp(4.25rem,8vw,6.75rem)] text-foreground lg:scroll-mt-32"
    >
      <div className={wrapCls}>
        <h2 className={h2Cls}>Low drawdown tools</h2>
        <p className="mt-4 max-w-[32em] text-pretty text-lg text-muted-foreground">
          A tool belongs here when the Max DD of its live signal is {LOW_DRAWDOWN_MAX_PCT}% or less.
          The orange part of the bar is that fall, the mark is the limit.
        </p>
        <RiskWarning className="mt-4" />
        <ul className="mt-[clamp(2.5rem,5vw,4rem)] flex flex-col gap-[clamp(2.75rem,4.6vw,3.75rem)]">
          {rows.map((r, i) => {
            const big = i === 0;
            return (
              <li
                key={r.product.slug}
                data-testid="home-low-row"
                className="flex flex-wrap items-center gap-x-9 gap-y-4"
              >
                <p
                  className={`w-full shrink-0 font-display font-semibold leading-[0.86] tracking-[-0.05em] lg:w-[27rem] ${big ? "text-[clamp(6rem,11vw,9rem)]" : "text-[clamp(3.75rem,6.4vw,5rem)]"}`}
                >
                  {shortPct(r.max_drawdown_pct)}
                </p>
                <div className="min-w-0 flex-[1_1_min(380px,100%)]">
                  <div className="flex items-center gap-4">
                    <Art
                      src={r.product.thumbnail_url}
                      className={big ? "w-24" : "w-[60px] rounded-xl"}
                    />
                    <div>
                      <h3
                        className={`font-semibold leading-tight ${big ? "text-[28px]" : "text-[21px]"}`}
                      >
                        <ToolLink slug={r.product.slug}>{r.product.name}</ToolLink>
                      </h3>
                      {r.tool && (
                        <p className="mt-1 text-[15px] text-muted-foreground">{r.tool.line}</p>
                      )}
                    </div>
                  </div>
                  <Figures r={r} className="mt-4" valueCls={big ? "text-[22px]" : "text-lg"} />
                  <div
                    role="img"
                    aria-label={`Max DD: ${shortPct(r.max_drawdown_pct)} of the account`}
                    className={`relative mt-4 overflow-hidden rounded bg-muted ${big ? "h-[22px]" : "h-3"}`}
                  >
                    <div className="h-full bg-loss" style={{ width: `${r.max_drawdown_pct}%` }} />
                    <div
                      className="absolute inset-y-0 w-0.5 bg-foreground"
                      style={{ left: `${LOW_DRAWDOWN_MAX_PCT}%` }}
                    />
                  </div>
                </div>
                {/* Fixed width, so every bar has the same full length. */}
                <div className="flex-[1_1_240px] lg:w-60 lg:flex-none">
                  {r.tool && <PriceAndBuy tool={r.tool} />}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function LatestTools({ tools, ranked }: ToolsProps) {
  const [first, ...rest] = tools;
  if (!first) return null;
  return (
    <section id="latest" data-testid="home-latest" className={sectionCls}>
      <div className={wrapCls}>
        <h2 className={h2Cls}>Latest tools</h2>
        <RiskWarning className="mt-4" />
        <div className="mt-8 grid gap-x-14 gap-y-11 lg:grid-cols-[1.25fr_1fr]">
          <article>
            <Art src={first.image} className="aspect-[1.2/1] w-full rounded-[20px]" />
            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-7 gap-y-3.5">
              <div className="flex-[1_1_280px]">
                <h3 className="text-3xl font-semibold leading-tight tracking-[-0.02em]">
                  <ToolLink slug={first.slug}>{first.name}</ToolLink>
                </h3>
                <p className="mb-3.5 mt-1.5 text-muted-foreground">{first.line}</p>
                <ToolFigures slug={first.slug} ranked={ranked} />
              </div>
              <PriceAndBuy tool={first} className="flex-[1_1_240px] lg:flex-none" />
            </div>
          </article>
          <ul className="flex flex-col justify-between gap-7">
            {rest.slice(0, 3).map((t) => (
              <li key={t.slug} className="flex items-center gap-5">
                <Art src={t.image} className="w-[clamp(6.5rem,14vw,11.25rem)]" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[21px] font-semibold leading-tight">
                    <ToolLink slug={t.slug}>{t.name}</ToolLink>
                  </h3>
                  <p className="mb-3 mt-1 text-[15px] leading-snug text-muted-foreground">
                    {t.line}
                  </p>
                  <ToolFigures slug={t.slug} ranked={ranked} />
                  <PriceAndBuy tool={t} className="flex-wrap gap-y-2.5" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function ScoreExplained() {
  return (
    <section id="score" className={sectionCls}>
      <div className={wrapCls}>
        <div className="flex flex-wrap items-end justify-between gap-x-14 gap-y-4">
          <h2 className={`${h2Cls} flex-[1_1_min(420px,100%)]`}>
            Half of every score is about drawdown
          </h2>
          <p className="flex-[1_1_min(380px,100%)] text-pretty text-[17px] text-muted-foreground">
            Scores run from 0 to 100 and blend six measures of the live signal. They describe past
            behaviour only. They are not a prediction.
          </p>
        </div>
        <ul className="mt-9 flex flex-col gap-1.5 lg:flex-row">
          {SCORE_WEIGHTS.map(([key, label, weight]) => (
            <li
              key={key}
              // Phones: 30% (the largest weight) fills the row. Desktop: one stacked bar.
              style={{ width: `${(weight / 30) * 100}%`, flexGrow: weight }}
              className="min-w-0 lg:basis-0"
            >
              <div
                className={`flex h-11 items-end rounded-md px-3 py-2.5 font-display text-lg font-semibold leading-none lg:h-24 lg:text-[27px] ${key.includes("drawdown") ? "bg-primary text-primary-foreground" : "bg-step text-white"}`}
              >
                {weight}%
              </div>
              <p className="mt-2 whitespace-nowrap text-[15px] font-medium leading-tight">
                {label}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
