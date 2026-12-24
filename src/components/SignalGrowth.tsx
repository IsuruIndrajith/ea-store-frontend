import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import type { SignalDetail } from "@/lib/api";
import { DASH, pct, tone } from "@/lib/format";

const BLUE = "#0A84FF"; // MQL5 chart blue, readable on the dark card

// Fixed locale so server and browser print the same text.
const amount = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function AccountPanel({ d }: { d: SignalDetail }) {
  const money = [
    ["Profit", d.profit],
    ["Equity", d.equity],
    ["Balance", d.balance],
    ["Initial deposit", d.initial_deposit],
    ["Withdrawals", d.withdrawals],
    ["Deposits", d.deposits],
  ] as const;
  const max = Math.max(0, ...money.map(([, v]) => Math.abs(v ?? 0)));
  const rows = [
    {
      label: "Growth",
      v: d.growth_pct,
      text: pct(d.growth_pct, true),
      width: 100,
      signed: true,
    },
    ...money.map(([label, v]) => ({
      label,
      v,
      text: v == null ? DASH : `${amount.format(v)}${d.currency ? ` ${d.currency}` : ""}`,
      width: max ? (Math.abs(v ?? 0) / max) * 100 : 0,
      signed: label === "Profit",
    })),
  ];
  return (
    <dl className="space-y-3 rounded-xl border bg-card p-4" data-testid="account-panel">
      {rows.map(({ label, v, text, width, signed }) => (
        <div key={label} data-testid="account-row">
          <div className="flex flex-wrap justify-between gap-x-3 text-sm">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={`font-semibold ${signed ? tone(v) : ""}`}>{text}</dd>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden="true">
            {v != null && (
              <div
                data-testid="account-bar"
                className={`h-1.5 rounded-full ${
                  signed ? (v < 0 ? "bg-red-600" : "bg-emerald-600") : "bg-[#0A84FF]"
                }`}
                style={{ width: `${width}%` }}
              />
            )}
          </div>
        </div>
      ))}
    </dl>
  );
}

function AxisTick({
  x,
  y,
  textAnchor,
  payload,
  values,
}: {
  x?: number;
  y?: number;
  textAnchor?: "start" | "middle" | "end";
  payload?: { value: string };
  values: Record<string, string>;
}) {
  const name = payload?.value ?? "";
  const [first, ...rest] = name.split(" ");
  const lines = [first, rest.join(" "), values[name]].filter(Boolean);
  // Lift the top label and centre the side ones so none overlaps the shape.
  const dy = -(lines.length - 1) * 6;
  return (
    <text x={x} y={y} textAnchor={textAnchor} className="fill-muted-foreground" fontSize={11}>
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i ? 12 : dy}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

export function SignalRadar({ d }: { d: SignalDetail }) {
  const win = d.win_rate_pct;
  const axes = [
    ["Algo trading", d.algo_trading_pct],
    ["Profit trades", win],
    ["Loss trades", win == null ? null : 100 - win],
    ["Trading activity", d.trading_activity_pct],
    ["Max deposit load", d.max_deposit_load_pct],
    ["Maximum drawdown", d.max_drawdown_pct],
  ] as const;
  if (axes.some(([, v]) => v == null)) return null;
  const data = axes.map(([axis, v]) => ({ axis, value: v as number }));
  const values = Object.fromEntries(data.map((a) => [a.axis, pct(a.value)]));
  return (
    <div
      className="rounded-xl border bg-card p-4"
      data-testid="signal-radar"
      role="img"
      aria-label={`Signal profile. ${data.map((a) => `${a.axis} ${values[a.axis]}`).join(", ")}.`}
    >
      <ChartContainer config={{}} className="aspect-auto h-72 w-full">
        <RadarChart data={data} outerRadius="55%">
          <PolarGrid />
          <PolarAngleAxis dataKey="axis" tick={<AxisTick values={values} />} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            dataKey="value"
            stroke={BLUE}
            strokeWidth={2}
            fill={BLUE}
            fillOpacity={0.25}
            isAnimationActive={false}
          />
        </RadarChart>
      </ChartContainer>
    </div>
  );
}

type Point = { trade: number; date: string; growth: number };

export function GrowthTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: Point }[];
}) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <div>Trade {p.trade}</div>
      <div className="text-muted-foreground">{p.date}</div>
      <div className="font-semibold">Growth {pct(p.growth, true)}</div>
    </div>
  );
}

export function GrowthChart({
  history,
  trades,
  fallback,
}: {
  history: SignalDetail["growth_history"];
  trades: number | null;
  fallback: ReactNode;
}) {
  const data: Point[] = (history ?? [])
    .map(([trade, date, growth]) => ({ trade, date, growth }))
    .filter((p) => Number.isFinite(p.trade) && Number.isFinite(p.growth));
  const first = data[0];
  const last = data[data.length - 1];
  if (data.length < 2 || !first || !last)
    return (
      <>
        {fallback}
        <p className="mt-2 text-xs text-muted-foreground" data-testid="growth-fallback">
          Dated history is not available yet.
        </p>
      </>
    );
  const count = trades ?? last.trade;
  return (
    <figure data-testid="growth-chart">
      <div className="text-right text-xs" style={{ color: BLUE }}>
        Growth, %
      </div>
      <div
        role="img"
        aria-label={`Growth chart: ${pct(last.growth, true)} growth, ${count} trades, ${first.date} to ${last.date}.`}
      >
        <ChartContainer config={{}} className="aspect-auto h-72 w-full">
          <AreaChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 8 }}>
            <CartesianGrid stroke="var(--border)" />
            <XAxis
              dataKey="trade"
              type="number"
              domain={["dataMin", "dataMax"]}
              allowDecimals={false}
              tickCount={8}
              tickLine={false}
            />
            <YAxis orientation="right" width={48} tickLine={false} />
            <ReferenceLine y={0} style={{ stroke: "var(--muted-foreground)" }} />
            <ChartTooltip content={<GrowthTooltip />} />
            <Area
              dataKey="growth"
              type="linear"
              baseValue={0}
              stroke={BLUE}
              strokeWidth={2}
              fill={BLUE}
              fillOpacity={0.18}
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </div>
      <div className="text-right text-xs text-muted-foreground">Trades</div>
      <figcaption className="mt-1 text-xs text-muted-foreground" data-testid="growth-caption">
        {first.date} to {last.date} · {count} trades
      </figcaption>
    </figure>
  );
}
