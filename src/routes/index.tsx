import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
import { productsQuery, categoriesQuery } from "@/lib/api";
import { ProductCard } from "@/components/ProductCard";
import { RiskWarning } from "@/components/RiskWarning";
import Mql5MarketWidget from "@/components/Mql5MarketWidget";

function HomeError({ error }: { error: Error }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-4xl">⚠</p>
      <h2 className="text-xl font-bold">Store backend not reachable</h2>
      <p className="text-sm text-muted-foreground">
        Make sure the Store backend is running on port 9000, then refresh.
      </p>
      <p className="font-mono text-xs text-muted-foreground/60">{error.message}</p>
      <button
        onClick={() => window.location.reload()}
        className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
      >
        Refresh
      </button>
    </div>
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Top10EA — Find & Compare the Best Forex Expert Advisors" },
      {
        name: "description",
        content:
          "Discover, test and run Expert Advisors for MT4 and MT5 with professional guides and tools.",
      },
      { property: "og:title", content: "Top10EA — Find & Compare the Best Forex Expert Advisors" },
      {
        property: "og:description",
        content: "Professional Forex EAs, indicators and trading tools.",
      },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(productsQuery()),
      context.queryClient.ensureQueryData(categoriesQuery()),
    ]);
  },
  errorComponent: ({ error }) => <HomeError error={error as Error} />,
  component: Index,
});

// ─── How it works steps ───────────────────────────────────────────────────────

const steps = [
  {
    num: "01",
    title: "Browse Expert Advisors",
    desc: "Explore EAs for MetaTrader by strategy, pair and timeframe, with clear descriptions.",
  },
  {
    num: "02",
    title: "Test before you trade",
    desc: "Compare backtests and run any EA on a demo account first.",
  },
  {
    num: "03",
    title: "Set up with confidence",
    desc: "Step-by-step guides for installing, configuring and monitoring your EA.",
  },
];

const faqs = [
  [
    "What is an Expert Advisor?",
    "An EA is an automated trading program that runs inside MetaTrader 4 or 5 and opens/closes trades automatically according to its strategy.",
  ],
  [
    "How do I receive my EA?",
    "After checkout you get an instant download link plus optimised set files and a step-by-step installation guide.",
  ],
  ["Do updates cost extra?", "No. Every purchase includes free lifetime updates and support."],
];

// ─── Page component ───────────────────────────────────────────────────────────

function Index() {
  const { data: products } = useSuspenseQuery(productsQuery());
  const { data: cats } = useSuspenseQuery(categoriesQuery());

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="text-xs font-semibold tracking-wide text-primary">
              Smart Forex Trading Solutions
            </span>
          </div>
          <h1 className="text-5xl font-bold leading-[1.08] sm:text-[3.5rem]">
            Automate your<br />
            forex strategy,<br />
            <span className="text-primary">around the clock.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
            Discover, test and run Expert Advisors with the guides and tools to use them well.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/tools"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Browse Expert Advisors
            </Link>
            <Link
              to="/tools"
              className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 font-semibold transition hover:border-primary hover:text-primary"
            >
              How it works <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        <Mql5MarketWidget />
      </section>

      {/* ── Category chips ────────────────────────────────────────────────── */}
      {cats.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-4">
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <Link
                key={c.slug}
                to="/category/$slug"
                params={{ slug: c.slug }}
                className="rounded-full border border-border/60 bg-card/50 px-4 py-1.5 text-sm text-muted-foreground transition hover:border-primary hover:text-primary"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── How it works ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.num}
              className="rounded-2xl border border-border/60 bg-card p-6 transition hover:border-primary/40"
            >
              <p className="font-display text-sm font-semibold text-primary/60">{s.num}</p>
              <h3 className="mt-3 font-display text-lg font-bold text-foreground">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Products ──────────────────────────────────────────────────────── */}
      {products.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-8">
          <div className="mb-8 flex items-end justify-between">
            <h2 className="text-3xl font-bold">Top Expert Advisors</h2>
            <Link to="/tools" className="text-sm text-primary transition hover:underline">
              View all →
            </Link>
          </div>
          <RiskWarning className="mb-4" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.slice(0, 8).map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      {/* ── Trust bar ─────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["⚡", "Instant delivery", "Download right after payment."],
            ["🔄", "Free updates", "Lifetime version upgrades."],
            ["🔒", "Secure checkout", "Encrypted payments."],
            ["💬", "24/7 support", "Help with install & setup."],
          ].map(([icon, t, d]) => (
            <div key={t} className="flex items-start gap-4 rounded-2xl border border-border/60 bg-card p-5">
              <span className="text-2xl leading-none">{icon}</span>
              <div>
                <p className="font-display font-semibold text-sm">{t}</p>
                <p className="mt-1 text-xs text-muted-foreground">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="mb-8 text-center text-3xl font-bold">Frequently Asked Questions</h2>
        {faqs.map(([q, a]) => (
          <details
            key={q}
            className="mb-3 rounded-xl border border-border/60 bg-card p-5 open:border-primary/40"
          >
            <summary className="cursor-pointer select-none font-semibold">{q}</summary>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p>
          </details>
        ))}
      </section>
    </>
  );
}
