import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import {
  SCORE_WEIGHTS,
  SIGNAL_SORTS,
  type SignalDetail,
  type SignalRow,
  type SignalSort,
} from "@/lib/api";
import { BuyButton } from "@/components/BuyButton";
import {
  btnPlain,
  ClosingBand,
  Crumbs,
  DeepBand,
  Figures,
  endCls,
  FactTable,
  h1Cls,
  leadCls,
  linkCls,
  mintButton,
  splitCls,
} from "@/components/PageParts";
import { RiskWarning } from "@/components/RiskWarning";
import { AccountPanel, GrowthChart, SignalRadar } from "@/components/SignalGrowth";
import { focusRing } from "@/components/home/focus";
import { Art, ChoiceButtons, h2Cls, sectionCls, wrapCls } from "@/components/home/shared";
import { ScoreExplained } from "@/components/home/ToolSections";
import { DASH, pct, shortDate, tone } from "@/lib/format";
import { FIGURES, hasFigures, shortPct } from "@/lib/home";

const num = (v: number | null | undefined, d = 2, suffix = "") =>
  v == null || !Number.isFinite(v) ? DASH : `${v.toFixed(d)}${suffix}`;

export function relTime(iso: string | null | undefined, now = Date.now()): string {
  const t = iso ? Date.parse(iso) : NaN;
  if (isNaN(t)) return DASH;
  const days = Math.floor((now - t) / 86_400_000);
  if (days < 1) return "today";
  if (days === 1) return "1 day ago";
  if (days < 60) return `${days} days ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export function Sparkline({
  curve,
  w = 120,
  h = 36,
  fluid = false,
  blue = false,
}: {
  curve: number[] | null;
  w?: number;
  h?: number;
  fluid?: boolean;
  blue?: boolean;
}) {
  const pts = (curve ?? []).filter((n) => Number.isFinite(n));
  if (pts.length < 2) return <span className="text-muted-foreground">{DASH}</span>;
  const min = Math.min(...pts);
  const span = Math.max(...pts) - min || 1;
  const xy = pts.map(
    (p, i) =>
      `${((i / (pts.length - 1)) * w).toFixed(1)},${(h - 3 - ((p - min) / span) * (h - 6)).toFixed(1)}`,
  );
  return (
    <svg
      data-testid="sparkline"
      width={fluid ? "100%" : w}
      height={fluid ? undefined : h}
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="Equity curve"
      className="max-w-full"
    >
      <polygon
        points={`0,${h} ${xy.join(" ")} ${w},${h}`}
        className={blue ? "fill-[#0A84FF]/15" : "fill-emerald-500/10"}
      />
      <polyline
        points={xy.join(" ")}
        fill="none"
        strokeWidth="1.8"
        className={blue ? "stroke-[#0A84FF]" : "stroke-emerald-600"}
      />
    </svg>
  );
}

const ID = "how-the-top10ea-score-works";

/** Step height in px of places 1 to 5. */
const STEPS = [236, 200, 168, 140, 114];

function Stairs({ rows }: { rows: SignalRow[] }) {
  return (
    <ol
      aria-label="Top 5 places"
      className="grid min-w-0 flex-[1_1_min(500px,100%)] grid-cols-5 items-end self-end"
    >
      {[4, 3, 2, 1, 0].map((i) => {
        const r = rows[i];
        if (!r) return <li key={i} style={{ height: STEPS[i] }} className="bg-step-open" />;
        return (
          <li key={i}>
            <Link
              to="/live-signal-ea/$slug"
              params={{ slug: r.product.slug }}
              className="block text-center transition-transform motion-safe:hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring"
            >
              {r.product.thumbnail_url && (
                <img
                  src={r.product.thumbnail_url}
                  alt=""
                  className="mx-auto mb-2.5 block aspect-square w-[72%] max-w-[84px] rounded-[16%] object-cover"
                />
              )}
              <span
                style={{ height: STEPS[i] }}
                className={`block pt-3 ${i === 0 ? "bg-mint text-mint-foreground" : "bg-step text-white"}`}
              >
                <span
                  className={`block font-display font-bold leading-[0.9] tracking-[-0.04em] ${i === 0 ? "text-7xl" : "text-[46px]"}`}
                >
                  {r.rank}
                </span>
                <span className="sr-only"> {r.product.name} </span>
                {r.score != null && (
                  <span className="mt-2 block text-sm">Score {Math.round(r.score)}</span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/** Desktop: one table-like line per EA. */
const lineCls =
  "lg:grid lg:grid-cols-[minmax(0,2.7fr)_1.3fr_.95fr_.8fr_.85fr_.95fr_.95fr_.85fr_.75fr] lg:items-center lg:gap-x-4";

function RankList({ rows }: { rows: SignalRow[] }) {
  return (
    <>
      <div
        aria-hidden="true"
        className={`mt-5 hidden border-b pb-3 text-sm leading-tight text-muted-foreground ${lineCls}`}
      >
        {[
          "Tool",
          "Score out of 100",
          ...FIGURES.map((f) => f.label),
          "Recovery factor",
          "Win rate",
        ].map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <ol className="mt-5 flex flex-col gap-2.5 lg:mt-0 lg:gap-0">
        {rows.map((r) => {
          const p = r.product;
          const facts: [string, string][] = [
            ...FIGURES.map((f): [string, string] => [f.label, f.value(r)]),
            ["Recovery factor", r.recovery_factor?.toFixed(2) ?? "n/a"],
            ["Win rate", shortPct(r.win_rate_pct)],
          ];
          return (
            <li
              key={p.slug}
              data-testid="ranking-row"
              className={`rounded-2xl bg-card px-4 py-5 lg:rounded-none lg:border-b lg:bg-transparent lg:px-0 lg:py-4 ${lineCls}`}
            >
              <div className="flex min-w-0 items-center gap-4">
                <span className="min-w-8 shrink-0 font-display text-4xl font-bold leading-none tracking-[-0.04em]">
                  {r.rank}
                </span>
                <Art src={p.thumbnail_url} className="w-[68px] rounded-xl" />
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold leading-tight">
                    <Link
                      to="/live-signal-ea/$slug"
                      params={{ slug: p.slug }}
                      className={`rounded-sm transition-colors hover:text-primary ${focusRing}`}
                    >
                      {p.name}
                    </Link>
                  </h3>
                  <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[15px]">
                    <Link
                      to="/live-signal-ea/$slug"
                      params={{ slug: p.slug }}
                      aria-label={`Full result: ${p.name}`}
                      className={linkCls}
                    >
                      Full result
                    </Link>
                    <Link
                      to="/product/$slug"
                      params={{ slug: p.slug }}
                      search={{ preview_token: undefined }}
                      aria-label={`Product page: ${p.name}`}
                      className={linkCls}
                    >
                      Product page
                    </Link>
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3 lg:mt-0">
                <span className="min-w-8 font-display text-2xl font-semibold leading-none">
                  {r.score == null ? "n/a" : Math.round(r.score)}
                </span>
                <span className="text-sm text-muted-foreground lg:sr-only">out of 100</span>
                <span
                  aria-hidden="true"
                  className="h-3 flex-1 overflow-hidden rounded-[3px] bg-muted"
                >
                  <span
                    className="block h-full bg-foreground"
                    style={{ width: `${Math.min(100, Math.max(0, r.score ?? 0))}%` }}
                  />
                </span>
              </div>
              <dl data-testid="figures" className="mt-4 grid grid-cols-3 gap-3 lg:contents">
                {facts.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[13px] text-muted-foreground lg:sr-only">{k}</dt>
                    <dd
                      className={`font-display text-lg font-semibold leading-tight ${k === "Max DD" ? "text-loss-ink" : ""}`}
                    >
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** Product-page link to the live-signal detail page; renders nothing without a url. */
export function LiveSignalLink({ url }: { url?: string | null | undefined }) {
  return url ? (
    <a
      href={url}
      data-testid="live-signal-link"
      className={`mt-5 inline-flex min-h-11 items-center text-[17px] ${linkCls}`}
    >
      See live signal results
    </a>
  ) : null;
}

/** What a buyer should know about a figure, next to its plain meaning. */
const MORE: Partial<Record<string, string>> = {
  "Monthly gain": "A single month can be far better or worse.",
  "Max DD": "Short for maximum drawdown. Smaller is calmer.",
  Gain: "A long record has had more time to grow.",
  "Profit factor":
    "Below 1, the trades lost money. A very high number usually means few losing trades so far.",
  "Days in history":
    "MQL5 counts whole weeks, so this can be a few days off. More days make the other figures easier to trust.",
};
const COLUMNS: [string, string][] = [
  ...FIGURES.map((f): [string, string] => [f.label, `${f.meaning} ${MORE[f.label] ?? ""}`]),
  [
    "Recovery factor",
    "Profit divided by the Max DD. Higher means it earned its losses back more times.",
  ],
  [
    "Win rate",
    "The share of trades that closed in profit. A high win rate can still lose money if the losses are large.",
  ],
];

export function RankingsView({
  rows,
  intro,
  sort,
  onSort,
}: {
  rows: SignalRow[];
  intro?: string | null;
  sort: SignalSort;
  onSort: (s: SignalSort) => void;
}) {
  const top = rows.slice(0, 10);
  const rest = rows.slice(10);
  const open = 10 - rows.length;
  const updated = rows
    .map((r) => r.stats_updated_at)
    .filter((d): d is string => d != null)
    .sort()
    .at(-1);
  // The steps always show the score order, whatever the list is sorted by.
  const byRank = [...rows].sort((a, b) => a.rank - b.rank);
  return (
    <>
      <section className="overflow-hidden bg-hero">
        <div
          className={`${wrapCls} flex flex-wrap items-end gap-x-[clamp(2rem,5vw,5rem)] gap-y-8 ${rows.length === 0 ? "pb-12" : ""}`}
        >
          <div className="min-w-0 flex-[1_1_min(440px,100%)] pb-[clamp(0.5rem,4vw,3.75rem)] pt-[clamp(1.75rem,3vw,2.75rem)]">
            <Crumbs items={[{ label: "Home", href: "/" }, { label: "Live Signal EA" }]} />
            <h1 className={`mt-4 ${h1Cls}`}>Live-signal Expert Advisors</h1>
            <p className={`mt-4 max-w-[32em] ${leadCls}`}>
              {intro ||
                "Ranked by the results of their public live trading signals, not by what the sales page says."}
            </p>
          </div>
          {rows.length > 0 && <Stairs rows={byRank} />}
        </div>
      </section>

      <div className={`${wrapCls} pt-[clamp(3rem,5vw,4.5rem)]`}>
        {rows.length === 0 ? (
          <div
            data-testid="rankings-empty"
            className="rounded-2xl bg-card p-[clamp(1.75rem,4vw,3.25rem)] text-lg text-muted-foreground"
          >
            No live-signal rankings available yet. Check back soon.
          </div>
        ) : (
          <>
            <section data-testid="top-10">
              <h2 className={h2Cls}>Top 10 live-signal EAs</h2>
              <div className="mt-6">
                <ChoiceButtons
                  label="Sort the ranking"
                  options={SIGNAL_SORTS.map(([, l]) => l)}
                  value={SIGNAL_SORTS.find(([v]) => v === sort)![1]}
                  onChange={(l) => onSort(SIGNAL_SORTS.find((x) => x[1] === l)![0])}
                />
              </div>
              <RiskWarning className="mt-4" />
              <RankList rows={top} />
              {open > 0 && (
                <p className="mt-6 max-w-[46em] text-pretty text-[17px]">
                  {open === 1 ? "Place 10 is" : `Places ${rows.length + 1} to 10 are`} open. An EA
                  joins the list when it has a live signal.
                </p>
              )}
            </section>
            {rest.length > 0 && (
              <section data-testid="more-signals" className={sectionCls}>
                <h2 className={h2Cls}>More live-signal EAs</h2>
                <RankList rows={rest} />
              </section>
            )}
            <p className="mt-3 text-sm text-muted-foreground">
              Source: MQL5 signal data{updated && `, updated ${shortDate(updated)}`}. n/a means the
              figure is not known yet.
            </p>
          </>
        )}
      </div>

      <ScoreExplained />

      <section className={`${wrapCls} ${sectionCls} ${endCls}`}>
        <h2 className={h2Cls}>What the figures mean</h2>
        <dl className="mt-8 grid gap-x-16 gap-y-7 text-[17px] md:grid-cols-2">
          {COLUMNS.map(([k, v]) => (
            <div key={k}>
              <dt className="font-display text-[22px] font-semibold">{k}</dt>
              <dd className="mt-1.5 text-pretty text-muted-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      </section>
      <ClosingBand title="Read the settings before you buy">
        <Link to="/setting-reviews" className={mintButton}>
          See the guides
        </Link>
      </ClosingBand>
    </>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Heatmap({ returns }: { returns: NonNullable<SignalDetail["monthly_returns"]> }) {
  const years = Object.keys(returns).sort().reverse();
  if (years.length === 0) return null;
  return (
    <section className={`${wrapCls} ${sectionCls}`} data-testid="monthly-heatmap">
      <h2 className={h2Cls}>Month by month</h2>
      <p className={`mt-3 ${leadCls}`}>Percent gained or lost. Empty months have no data.</p>
      <div
        className={`mt-7 overflow-x-auto ${focusRing}`}
        tabIndex={0}
        role="group"
        aria-label="Monthly returns"
      >
        <table className="w-full min-w-[820px] table-fixed border-separate border-spacing-1 text-center">
          <thead>
            <tr>
              <th scope="col" className="text-left text-sm font-medium text-muted-foreground">
                Year
              </th>
              {MONTHS.map((m) => (
                <th key={m} scope="col" className="pb-1 text-sm font-medium text-muted-foreground">
                  {m}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {years.map((y) => (
              <tr key={y}>
                <th scope="row" className="text-left font-display text-lg font-semibold">
                  {y}
                </th>
                {MONTHS.map((m, i) => {
                  const v = returns[y]?.[String(i + 1)];
                  return (
                    <td
                      key={m}
                      data-testid="heat-cell"
                      className={`h-[52px] rounded-md font-semibold ${v == null ? "bg-card" : ""}`}
                      style={
                        v == null
                          ? undefined
                          : {
                              // Capped, so the number stays readable on the strongest tint.
                              backgroundColor: `color-mix(in srgb, var(--${v < 0 ? "loss" : "primary"}) ${Math.min(45, 16 + Math.abs(v) * 3)}%, var(--background))`,
                            }
                      }
                    >
                      {v != null && `${v > 0 ? "+" : ""}${v.toFixed(1)}`}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export function DetailView({ d, now }: { d: SignalDetail; now?: number }) {
  const p = d.product;
  const hold = d.avg_holding_hours;
  const drop = d.max_drawdown_pct;
  const subtitle = [
    d.trades != null && `${d.trades.toLocaleString("en-US")} trades`,
    !!d.symbols?.length && `on ${d.symbols.join(", ")}`,
  ].filter(Boolean);
  const facts: [string, string][] = [
    ["Trades per week", num(d.trades_per_week, 1)],
    [
      "Average time in a trade",
      hold == null
        ? DASH
        : hold < 48
          ? `${Number(hold.toFixed(1))} hours`
          : `${(hold / 24).toFixed(1)} days`,
    ],
    [
      "Buy and sell trades",
      d.long_pct == null
        ? DASH
        : `${d.long_pct.toFixed(0)}% buy, ${(100 - d.long_pct).toFixed(0)}% sell`,
    ],
    ["Win rate", pct(d.win_rate_pct)],
    ["Profit factor", num(d.profit_factor)],
    ["Recovery factor", num(d.recovery_factor)],
    ["Sharpe ratio", num(d.sharpe)],
    ...(d.symbols?.length ? [["Market", d.symbols.join(", ")] as [string, string]] : []),
  ];
  return (
    <>
      <section className="overflow-hidden bg-hero">
        <div
          className={`${wrapCls} flex flex-wrap items-end justify-between gap-x-[clamp(2rem,5vw,5rem)] gap-y-7 pt-[clamp(1.75rem,3vw,2.75rem)]`}
        >
          <div className="min-w-0 flex-[1_1_min(500px,100%)] pb-[clamp(1rem,4vw,3.75rem)]">
            <Crumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Live Signal EA", href: "/live-signal-ea" },
                { label: p.name },
              ]}
            />
            <h1 className={`mt-4 ${h1Cls}`}>
              {p.name}
              {p.version ? ` v${p.version.replace(/^v/i, "")}` : ""} live result
            </h1>
            {subtitle.length > 0 && <p className={`mt-4 ${leadCls}`}>{subtitle.join(" ")}</p>}
            {hasFigures(d) && (
              <Figures r={d} className="mt-6 max-w-[620px]" valueCls="text-[28px]" />
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3.5">
              <BuyButton
                buyUrl={p.buy_url ?? null}
                eaName={p.name}
                variant="large"
                className="min-w-[180px]"
              />
              <Link
                to="/product/$slug"
                params={{ slug: p.slug }}
                search={{ preview_token: undefined }}
                className={btnPlain}
              >
                Product page
              </Link>
            </div>
            <RiskWarning className="mt-3.5 max-w-[46em]" />
          </div>
          <div className="mx-auto flex items-end lg:mx-0">
            <Art
              src={p.thumbnail_url}
              className="mb-6 mr-3.5 w-[clamp(8rem,14vw,12.5rem)] rounded-[20px]"
            />
            <div className="h-[clamp(14.5rem,25vw,22.5rem)] w-[clamp(8.75rem,16vw,14.5rem)] bg-mint p-5 text-center text-mint-foreground">
              <p
                className={`font-display font-bold leading-[0.86] tracking-[-0.04em] ${d.rank < 10 ? "text-[clamp(8rem,14vw,12.5rem)]" : "text-[clamp(5rem,9vw,8rem)]"}`}
              >
                <span className="sr-only">Live-signal rank </span>
                {d.rank}
              </p>
              {d.score != null && (
                <p className="mt-3.5 font-semibold sm:text-lg">
                  Score {Math.round(d.score)} of 100
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className={`${wrapCls} ${sectionCls}`}>
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-3.5">
          <h2 className={h2Cls}>How the account moved</h2>
          {d.growth_pct != null && (
            <p
              className={`font-display text-[clamp(2.1rem,3.7vw,3.25rem)] font-semibold leading-tight tracking-[-0.03em] ${tone(d.growth_pct)}`}
            >
              Gain {shortPct(d.growth_pct)}
            </p>
          )}
        </div>
        <div className="mt-7 rounded-2xl bg-card p-4 sm:p-6">
          <GrowthChart
            history={d.growth_history}
            fallback={<Sparkline curve={d.curve} w={640} h={200} fluid blue />}
          />
        </div>
        <div className="mt-3.5 grid gap-3.5 md:grid-cols-2 [&>:only-child]:md:col-span-2">
          <AccountPanel d={d} />
          <SignalRadar d={d} />
        </div>
      </section>

      {drop != null && (
        <DeepBand>
          <div className="flex flex-wrap items-end gap-x-[clamp(2.5rem,5vw,5rem)] gap-y-7">
            <p className="font-display text-[clamp(6.5rem,18vw,17rem)] font-semibold leading-[0.8] tracking-[-0.06em]">
              {shortPct(drop)}
            </p>
            <div className="flex-[1_1_min(420px,100%)]">
              <h2 className={h2Cls}>Max DD, the worst fall so far</h2>
              <p className={`mt-3.5 max-w-[32em] ${leadCls}`}>
                The deepest fall from a high point. An account that stood at $1,000 would have shown{" "}
                {usd(1000 - drop * 10)}. Your own fall can be deeper.
              </p>
              <div
                role="img"
                aria-label={`Max DD: ${shortPct(drop)} of the account`}
                className="mt-6 h-[26px] overflow-hidden rounded-[5px] bg-muted"
              >
                <div
                  className="h-full bg-loss"
                  style={{ width: `${Math.min(100, Math.max(0, drop))}%` }}
                />
              </div>
            </div>
          </div>
        </DeepBand>
      )}

      <section id={ID} className={`${wrapCls} ${sectionCls}`} data-testid="score-breakdown">
        <div className="flex flex-wrap items-end justify-between gap-x-14 gap-y-4">
          <h2 className={`${h2Cls} flex-[1_1_min(420px,100%)]`}>
            {d.score == null
              ? "How the Top10EA Score works"
              : `Where its ${Math.round(d.score)} points come from`}
          </h2>
          <p className={`flex-[1_1_min(380px,100%)] ${leadCls}`}>
            Each measure can earn a set number of points. The score describes past behaviour only
            and is not a prediction.
          </p>
        </div>
        <ul className="mt-9 flex flex-col gap-3.5 text-[17px]">
          {SCORE_WEIGHTS.map(([k, label, w]) => {
            const v = d.score_breakdown?.[k] ?? null;
            return (
              <li key={k} className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
                <span className="flex-[1_1_auto] font-medium sm:w-48 sm:flex-none">{label}</span>
                <span className="order-3 basis-full sm:order-none sm:flex-1 sm:basis-0">
                  <span
                    className="block h-10 overflow-hidden rounded-md bg-muted"
                    style={{ width: `${(w / 30) * 100}%` }}
                  >
                    <span
                      className="block h-full bg-primary"
                      style={{ width: `${Math.min(100, Math.max(0, v ?? 0))}%` }}
                    />
                  </span>
                </span>
                <span className="w-28 text-right sm:text-left">
                  <strong className="font-display">
                    {v == null ? DASH : Number(((w * v) / 100).toFixed(1))}
                  </strong>{" "}
                  of {w}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {d.monthly_returns && <Heatmap returns={d.monthly_returns} />}

      <section className={`${wrapCls} ${sectionCls} ${endCls}`}>
        <div className={splitCls}>
          <div>
            <h2 className={h2Cls}>How it trades day to day</h2>
            <p data-testid="signal-source" className={`mt-3.5 ${leadCls}`}>
              Source: MQL5 signal data. Growth &amp; trades updated {relTime(d.updated_at, now)};
              risk statistics updated {relTime(d.stats_updated_at, now)}.
            </p>
            {d.signal_url && (
              <a
                href={d.signal_url}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-3 inline-flex min-h-11 items-center gap-1.5 ${linkCls}`}
              >
                View this signal on MQL5 <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            <p className="mt-3 text-muted-foreground">
              Past performance does not guarantee future results.
            </p>
          </div>
          <FactTable rows={facts} testId="key-stats" />
        </div>
      </section>
      <ClosingBand title="See how it compares">
        <Link to="/live-signal-ea" search={{ sort: undefined }} className={mintButton}>
          Back to the ranking
        </Link>
      </ClosingBand>
    </>
  );
}
