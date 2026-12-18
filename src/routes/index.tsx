import { pageHead, organizationLd, websiteLd } from "@/lib/seo";
import { OFFER_PAGES_ENABLED } from "@/lib/offers";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { eaCategoriesQuery, productsPageQuery } from "@/lib/api";
import { offersQuery } from "@/lib/offers";
import { OfferCard } from "@/components/OfferCard";
import { BRAND } from "@/config/brand";
import { ProductCard } from "@/components/ProductCard";
import { RiskWarning } from "@/components/RiskWarning";
import { HomeHero } from "@/components/home/HomeHero";
import { CategoryButtons } from "@/components/home/CategoryButtons";
import { EaLogoWidget } from "@/components/home/EaLogoWidget";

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
  head: () =>
    pageHead({
      title: "Top10EA.com | Top Forex EAs, Ranked and Reviewed",
      rawTitle: true,
      description:
        "Discover, test and run Expert Advisors for MT4 and MT5 with professional guides and tools.",
      path: "/",
      ld: [organizationLd(), websiteLd()],
    }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(topEasQuery);
  },
  errorComponent: ({ error }) => <HomeError error={error as Error} />,
  component: Index,
});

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

// Separate orderings (user decision 2026-12-03): Top EAs = newest; widget = default ranking (no sort param).
const topEasQuery = productsPageQuery({ sort: "newest", per_page: 8 });
const widgetQuery = productsPageQuery({ per_page: 10 });

function Index() {
  const { data: top } = useSuspenseQuery(topEasQuery);
  const cats = useQuery({ ...eaCategoriesQuery(), retry: false });
  const widget = useQuery({ ...widgetQuery, retry: false });
  const bundles = useQuery({ ...offersQuery("bundle"), retry: false, enabled: OFFER_PAGES_ENABLED });
  const memberships = useQuery({ ...offersQuery("membership"), retry: false, enabled: OFFER_PAGES_ENABLED });
  const products = top.data;
  const offers = [...(bundles.data ?? []), ...(memberships.data ?? [])].slice(0, 3);

  const all = cats.data ?? [];
  const bySlug = new Map(all.map((c) => [c.slug, c]));
  const parents = new Set(all.map((c) => c.parent_slug).filter(Boolean));
  const leaves = all
    .filter((c) => !parents.has(c.slug) && c.product_count >= 1)
    .sort((a, b) => a.sort_order - b.sort_order);
  const items = leaves.slice(0, 6).map((c) => {
    const parent = c.parent_slug ? bySlug.get(c.parent_slug) : undefined;
    return { label: parent ? `${parent.name} - ${c.name}` : c.name, to: `/${c.path.replace(/^\//, "")}` };
  });

  return (
    <>
      <HomeHero
        logo={{ ...BRAND.logo, alt: BRAND.name }}
        title={BRAND.tagline}
        categories={
          <CategoryButtons
            items={items}
            loading={cats.isPending}
            {...(leaves.length > 6 ? { moreHref: "/tools" } : {})}
          />
        }
        widget={
          <EaLogoWidget
            items={(widget.data?.data ?? []).map((p) => ({
              name: p.name,
              slug: p.slug,
              thumbnail_url: p.thumbnail_url ?? null,
            }))}
            loading={widget.isPending}
          />
        }
      />

      {products.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 lg:py-14">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="font-display text-2xl font-bold lg:text-3xl">Top Expert Advisors</h2>
            <div className="flex gap-4 text-sm">
              <Link to="/live-signal-ea" search={{ sort: undefined }} className="text-primary transition hover:underline">
                Live signal rankings
              </Link>
              <Link to="/tools" className="text-primary transition hover:underline">
                View all →
              </Link>
            </div>
          </div>
          <RiskWarning className="mb-4" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-10 lg:py-14">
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
                <p className="font-display text-sm font-semibold">{t}</p>
                <p className="mt-1 text-xs text-muted-foreground">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {offers.length > 0 && (
        <section data-testid="home-offers" className="mx-auto max-w-7xl px-4 py-10 lg:py-14">
          <h2 className="mb-6 font-display text-2xl font-bold lg:text-3xl">Bundles and Memberships</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <OfferCard key={`${o.type}-${o.slug}`} offer={o} />
            ))}
          </div>
        </section>
      )}

      {/* Part B slot (Reviews + Guides teasers): intentionally empty in Part A. */}

      <section className="mx-auto max-w-3xl px-4 py-10 lg:py-14">
        <h2 className="mb-8 text-center font-display text-2xl font-bold lg:text-3xl">
          Frequently Asked Questions
        </h2>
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

      <section className="mx-auto max-w-7xl px-4 pb-10 lg:pb-14">
        <RiskWarning />
      </section>
    </>
  );
}
