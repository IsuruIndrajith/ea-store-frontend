import { Link } from "@tanstack/react-router";
import { SIGNAL_SORTS, type SignalDetail, type SignalRow, type SignalSort } from "@/lib/api";
import { BuyButton } from "@/components/BuyButton";
import { RiskWarning } from "@/components/RiskWarning";
import { AccountPanel, GrowthChart, SignalRadar } from "@/components/SignalGrowth";
import { DASH, pct, tone } from "@/lib/format";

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

export function ScoreRing({ score, size = 44 }: { score: number | null; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const v = score == null ? 0 : Math.max(0, Math.min(100, score));
  return (
    <div
      data-testid="score-ring"
      className="relative inline-flex shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth="4"
          className="stroke-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          className="stroke-primary"
          strokeDasharray={`${(c * v) / 100} ${c}`}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">
        {score == null ? DASH : Math.round(score)}
      </span>
    </div>
  );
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

function Thumb({ src, alt, size }: { src: string | null; alt: string; size: number }) {
  return src ? (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      className="shrink-0 rounded-lg object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <div className="shrink-0 rounded-lg bg-muted" style={{ width: size, height: size }} />
  );
}

const ID = "how-the-top10ea-score-works";

function Table({ rows }: { rows: SignalRow[] }) {
  const th =
    "px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap";
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full min-w-[880px] text-sm">
        <thead>
          <tr className="border-b">
            {[
              "Rank",
              "Tool",
              "Score",
              "Gain / month",
              "Growth / weeks",
              "Max drawdown",
              "Profit factor",
              "Recovery",
              "Win rate",
              "Equity curve",
              "",
            ].map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.product.slug} data-testid="ranking-row" className="border-b last:border-0">
              <td className="px-2 py-3 font-semibold">{r.rank}</td>
              <td className="px-2 py-3">
                <div className="flex items-center gap-3">
                  <Thumb src={r.product.thumbnail_url} alt={r.product.name} size={44} />
                  <div>
                    <div className="font-semibold">{r.product.name}</div>
                    {r.product.version && (
                      <div className="text-xs text-muted-foreground">
                        v{r.product.version.replace(/^v/i, "")}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-2 py-3">
                <ScoreRing score={r.score} />
              </td>
              <td className={`px-2 py-3 font-medium ${tone(r.monthly_gain_pct)}`}>
                {pct(r.monthly_gain_pct, true)}
              </td>
              <td className="px-2 py-3">
                <div className={tone(r.growth_pct)}>{pct(r.growth_pct, true)}</div>
                <div className="text-xs text-muted-foreground">{num(r.weeks, 0)} wks</div>
              </td>
              <td className="px-2 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 rounded-full bg-muted">
                    <div
                      className="h-1.5 rounded-full bg-amber-500"
                      style={{
                        width: `${Math.min(100, Math.max(0, r.max_drawdown_pct ?? 0) * 2)}%`,
                      }}
                    />
                  </div>
                  {pct(r.max_drawdown_pct)}
                </div>
              </td>
              <td className="px-2 py-3">{num(r.profit_factor)}</td>
              <td className="px-2 py-3">{num(r.recovery_factor)}</td>
              <td className="px-2 py-3">{pct(r.win_rate_pct)}</td>
              <td className="px-2 py-3">
                <Sparkline curve={r.curve} w={96} />
              </td>
              <td className="px-2 py-3">
                <div className="flex flex-col gap-1 whitespace-nowrap text-xs font-semibold">
                  <Link
                    to="/product/$slug"
                    params={{ slug: r.product.slug }}
                    search={{ preview_token: undefined }}
                    className="rounded-full bg-primary px-3 py-1 text-center text-primary-foreground"
                  >
                    View product
                  </Link>
                  <Link
                    to="/live-signal-ea/$slug"
                    params={{ slug: r.product.slug }}
                    className="text-center text-primary hover:underline"
                  >
                    Learn more
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Product-page link to the live-signal detail page; renders nothing without a url. */
export function LiveSignalLink({ url }: { url?: string | null | undefined }) {
  return url ? (
    <a href={url} data-testid="live-signal-link" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
      See live signal results →
    </a>
  ) : null;
}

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
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl font-bold tracking-tight">Live-signal Expert Advisors</h1>
      {intro && <p className="mt-3 max-w-3xl text-muted-foreground">{intro}</p>}
      <p className="mt-3 max-w-3xl text-muted-foreground">
        Expert Advisors ranked by the results of their public live trading signals. The Top10EA
        Score (0–100) combines return against drawdown, profit factor, recovery factor, track record
        and consistency.{" "}
        <Link
          to="/live-signal-ea/$slug"
          params={{ slug: top[0]?.product.slug ?? "" }}
          hash={ID}
          className={top[0] ? "text-primary underline" : "hidden"}
        >
          How the score works
        </Link>
      </p>
      <div className="mt-6 flex items-center gap-2">
        <label htmlFor="signal-sort" className="text-sm font-medium">
          Sort by
        </label>
        <select
          id="signal-sort"
          data-testid="sort-select"
          value={sort}
          onChange={(e) => onSort(e.target.value as SignalSort)}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        >
          {SIGNAL_SORTS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      {rows.length === 0 ? (
        <div
          data-testid="rankings-empty"
          className="mt-8 rounded-2xl border border-dashed p-16 text-center text-muted-foreground"
        >
          No live-signal rankings available yet. Check back soon.
        </div>
      ) : (
        <>
          <section data-testid="top-10" className="mt-8">
            <h2 className="mb-3 text-2xl font-bold">Top 10 live-signal EAs</h2>
            <Table rows={top} />
          </section>
          {rest.length > 0 && (
            <section data-testid="more-signals" className="mt-10">
              <h2 className="mb-3 text-2xl font-bold">More live-signal EAs</h2>
              <Table rows={rest} />
            </section>
          )}
        </>
      )}
      <RiskWarning className="mt-6" />
    </div>
  );
}

const BREAKDOWN: [keyof NonNullable<SignalDetail["score_breakdown"]>, string, number][] = [
  ["return_vs_drawdown", "Return vs drawdown", 30],
  ["drawdown", "Drawdown", 20],
  ["profit_factor", "Profit factor", 15],
  ["recovery_factor", "Recovery factor", 15],
  ["track_record", "Track record", 10],
  ["consistency", "Consistency", 10],
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Stat({ label, value, cls = "" }: { label: string; value: string; cls?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`mt-1 text-xl font-bold ${cls}`}>{value}</div>
    </div>
  );
}

export function DetailView({ d, now }: { d: SignalDetail; now?: number }) {
  const p = d.product;
  const years = Object.keys(d.monthly_returns ?? {})
    .sort()
    .reverse();
  const hold = d.avg_holding_hours;
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <Link
        to="/live-signal-ea"
        search={{ sort: undefined }}
        className="text-sm text-primary hover:underline"
      >
        ← All live-signal EAs
      </Link>
      <header className="mt-4 flex flex-wrap items-center gap-4">
        <Thumb src={p.thumbnail_url} alt={p.name} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold">
            {p.name}
            {p.version ? ` v${p.version.replace(/^v/i, "")}` : ""}
          </h1>
          <p className="text-sm text-muted-foreground">Live-signal rank #{d.rank}</p>
        </div>
        <ScoreRing score={d.score} size={64} />
        <div className="flex w-full flex-col gap-2 sm:w-64">
          <Link
            to="/product/$slug"
            params={{ slug: p.slug }}
            search={{ preview_token: undefined }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 text-sm font-semibold hover:border-primary"
          >
            View product
          </Link>
          <BuyButton buyUrl={p.buy_url ?? null} eaName={p.name} />
        </div>
      </header>

      <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4" data-testid="key-stats">
        <Stat
          label="Gain / month"
          value={pct(d.monthly_gain_pct, true)}
          cls={tone(d.monthly_gain_pct)}
        />
        <Stat label="Total growth" value={pct(d.growth_pct, true)} cls={tone(d.growth_pct)} />
        <Stat label="Max drawdown" value={pct(d.max_drawdown_pct)} />
        <Stat label="Profit factor" value={num(d.profit_factor)} />
        <Stat label="Recovery factor" value={num(d.recovery_factor)} />
        <Stat label="Win rate" value={pct(d.win_rate_pct)} />
        <Stat label="Weeks live" value={num(d.weeks, 0)} />
        <Stat label="Trades" value={num(d.trades, 0)} />
      </section>

      <section className="mt-8 grid gap-3 md:grid-cols-2">
        <AccountPanel d={d} />
        <SignalRadar d={d} />
      </section>

      <section className="mt-8">
        <h2 className="mb-2 text-xl font-bold">Growth</h2>
        <div className="rounded-xl border bg-card p-4">
          <GrowthChart
            history={d.growth_history}
            trades={d.trades}
            fallback={<Sparkline curve={d.curve} w={640} h={200} fluid blue />}
          />
        </div>
      </section>

      {years.length > 0 && (
        <section className="mt-8" data-testid="monthly-heatmap">
          <h2 className="mb-2 text-xl font-bold">Monthly returns</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-separate border-spacing-1 text-xs">
              <thead>
                <tr>
                  <th />
                  {MONTHS.map((m) => (
                    <th key={m} className="font-medium text-muted-foreground">
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {years.map((y) => (
                  <tr key={y}>
                    <th className="pr-2 text-left font-medium">{y}</th>
                    {MONTHS.map((_, i) => {
                      const v = d.monthly_returns?.[y]?.[String(i + 1)];
                      const a = v == null ? 0 : Math.min(0.85, 0.15 + Math.abs(v) / 20);
                      return (
                        <td
                          key={i}
                          data-testid="heat-cell"
                          className="rounded px-1 py-2 text-center"
                          style={{
                            backgroundColor:
                              v == null
                                ? undefined
                                : `${v < 0 ? "rgba(220,38,38," : "rgba(5,150,105,"}${a})`,
                          }}
                        >
                          {v == null ? "" : v.toFixed(1)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section id={ID} className="mt-8 scroll-mt-24" data-testid="score-breakdown">
        <h2 className="mb-2 text-xl font-bold">How the Top10EA Score works</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          The score (0–100) is a weighted blend of six measures taken from the live signal. It
          describes past behaviour only and is not a prediction.
        </p>
        <ul className="space-y-3">
          {BREAKDOWN.map(([k, label, w]) => {
            const v = d.score_breakdown?.[k] ?? null;
            return (
              <li key={k}>
                <div className="flex justify-between text-sm">
                  <span>
                    {label} <span className="text-muted-foreground">({w}% weight)</span>
                  </span>
                  <span className="font-semibold">{num(v, 0)}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-muted">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${v ?? 0}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="mb-2 text-xl font-bold">Risk and trading behaviour</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Sharpe ratio" value={num(d.sharpe)} />
          <Stat label="Trades / week" value={num(d.trades_per_week, 1)} />
          <Stat
            label="Avg holding time"
            value={
              hold == null
                ? DASH
                : hold < 48
                  ? `${hold.toFixed(1)} h`
                  : `${(hold / 24).toFixed(1)} days`
            }
          />
          <Stat
            label="Long / short"
            value={
              d.long_pct == null
                ? DASH
                : `${d.long_pct.toFixed(0)}% / ${(100 - d.long_pct).toFixed(0)}%`
            }
          />
        </div>
        {d.symbols && d.symbols.length > 0 && (
          <p className="mt-3 text-sm">Symbols traded: {d.symbols.join(", ")}</p>
        )}
      </section>

      <footer className="mt-10 space-y-1 text-xs text-muted-foreground">
        <p data-testid="signal-source">
          Source: MQL5 signal data. Growth &amp; trades updated {relTime(d.updated_at, now)}; risk
          statistics updated {relTime(d.stats_updated_at, now)}.
        </p>
        <p>Past performance does not guarantee future results.</p>
      </footer>
    </div>
  );
}
