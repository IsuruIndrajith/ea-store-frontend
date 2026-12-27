import { pageHead, organizationLd, websiteLd } from "@/lib/seo";
import { OFFER_PAGES_ENABLED, offersQuery } from "@/lib/offers";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { signalRankingsQuery } from "@/lib/api";
import { homeGuidesQuery, homeToolsQuery } from "@/lib/home";
import { BEST_SELLING_SLUGS } from "@/config/home";
import { BRAND } from "@/config/brand";
import { OfferCard } from "@/components/OfferCard";
import { focusRing } from "@/components/home/focus";
import { HomeRanking } from "@/components/home/HomeRanking";
import { HomeStairs } from "@/components/home/HomeStairs";
import { Art, h2Cls, sectionCls, wrapCls } from "@/components/home/shared";
import { ToolFinder } from "@/components/home/ToolFinder";
import {
  BestSelling,
  LatestTools,
  LowDrawdown,
  ScoreExplained,
} from "@/components/home/ToolSections";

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
  loader: async ({ context: { queryClient } }) => {
    // Only the tools are required; the page still works without rankings. Guides load in the browser.
    const [tools] = await Promise.all([
      queryClient.ensureQueryData(homeToolsQuery()),
      queryClient.prefetchQuery({ ...signalRankingsQuery(), retry: false }),
    ]);
    // Returned so the browser starts with the server's data; without it the page blanks and refetches.
    return { tools, rankings: queryClient.getQueryData(signalRankingsQuery().queryKey) };
  },
  errorComponent: ({ error }) => <HomeError error={error as Error} />,
  component: Index,
});

const steps = [
  ["Pay and get your download link", "The link arrives after payment."],
  [
    "Install the EA and its set files",
    "A step-by-step guide comes with it. Stuck? Message us on Telegram, 24/7.",
  ],
  ["Run it on a demo account", "Updates are free for life."],
];

const faqs = [
  [
    "What is an Expert Advisor?",
    "A trading program that runs inside MetaTrader 4 or 5. It opens and closes trades for you, following a fixed strategy.",
  ],
  [
    "Will it make me money?",
    "Nobody can promise that. An EA can lose money, and a good history does not guarantee a good future. Test on demo and only trade what you can afford to lose.",
  ],
  [
    "Can I get a refund?",
    "Yes, within 14 days if the product does not work on its stated platform and we cannot fix it, differs from its description, or never reached you. Trading losses are not covered.",
  ],
  ["Do updates cost extra?", "No. Every purchase includes free lifetime updates and support."],
  [
    "Do I need a VPS?",
    "It is not strictly required, but most EA vendors recommend one. A VPS keeps the EA running when your computer is off or your connection drops.",
  ],
];

const linkCls = `font-medium text-primary underline underline-offset-4 ${focusRing}`;

function Index() {
  const initial = Route.useLoaderData();
  const { data: tools } = useSuspenseQuery({ ...homeToolsQuery(), initialData: initial.tools });
  const rankings = useQuery({
    ...signalRankingsQuery(),
    retry: false,
    ...(initial.rankings && { initialData: initial.rankings }),
    staleTime: 60_000,
  });
  const guides = useQuery({ ...homeGuidesQuery(), retry: false }).data ?? [];
  const bundles = useQuery({
    ...offersQuery("bundle"),
    retry: false,
    enabled: OFFER_PAGES_ENABLED,
  });
  const memberships = useQuery({
    ...offersQuery("membership"),
    retry: false,
    enabled: OFFER_PAGES_ENABLED,
  });
  const offers = [...(bundles.data ?? []), ...(memberships.data ?? [])].slice(0, 3);

  const bySlug = new Map(tools.map((t) => [t.slug, t]));
  const ranked = (rankings.data ?? []).map((r) => ({ ...r, tool: bySlug.get(r.product.slug) }));
  const top = ranked.slice(0, 10);
  const bestSelling = BEST_SELLING_SLUGS.flatMap((slug) => bySlug.get(slug) ?? []);

  return (
    <>
      <HomeStairs ranked={top} />
      <HomeRanking ranked={top} />
      <BestSelling tools={bestSelling} />
      <LowDrawdown ranked={ranked} />
      <LatestTools tools={tools.slice(0, 4)} />
      <ScoreExplained />
      <ToolFinder tools={tools} />

      {offers.length > 0 && (
        <section data-testid="home-offers" className={`${sectionCls} ${wrapCls}`}>
          <h2 className={`mb-8 ${h2Cls}`}>Bundles and Memberships</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <OfferCard key={`${o.type}-${o.slug}`} offer={o} />
            ))}
          </div>
        </section>
      )}

      <section className={sectionCls}>
        <div className={`${wrapCls} flex flex-wrap gap-x-16 gap-y-9`}>
          <div className="flex-[1_1_min(340px,100%)]">
            <h2 className={h2Cls}>From checkout to a demo account</h2>
            <p className="mt-4 text-pretty text-[17px] text-muted-foreground">
              Payment runs on bestforextool.com and is encrypted. Go live only when you are happy
              with how the EA behaves.
            </p>
          </div>
          <ol className="flex flex-[1.2_1_min(480px,100%)] list-decimal flex-col gap-6 pl-[1.3em] font-display text-[clamp(1.4rem,2.3vw,1.75rem)] font-semibold leading-tight tracking-[-0.015em]">
            {steps.map(([title, text]) => (
              <li key={title}>
                {title}
                <p className="mt-1.5 font-sans text-[17px] font-normal leading-normal tracking-normal text-muted-foreground">
                  {text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {guides.length > 0 && (
        <section id="guides" data-testid="home-guides" className={sectionCls}>
          <div className={wrapCls}>
            <div className="flex flex-wrap items-center gap-x-16 gap-y-7 rounded-[20px] bg-hero p-[clamp(1.75rem,5vw,3.75rem)]">
              <div className="flex-[1_1_min(340px,100%)]">
                <h2 className={h2Cls}>Read the settings before you buy</h2>
                <p className="mt-4 text-pretty text-[17px] text-muted-foreground">
                  Free guides to what each setting does, which values to start with and how to load
                  them.
                </p>
              </div>
              <ul className="flex flex-[1_1_min(400px,100%)] flex-col gap-1.5">
                {guides.map((g) => (
                  <li key={g.slug}>
                    <Link
                      to="/setting-reviews/$slug"
                      params={{ slug: g.slug }}
                      search={{ preview_token: undefined }}
                      className={`flex items-center gap-4 py-2 text-[19px] ${linkCls}`}
                    >
                      <Art src={g.image} className="w-[60px] rounded-[10px]" />
                      {g.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      <section id="faq" className={`${sectionCls} pb-[clamp(4.75rem,9.4vw,7.75rem)]`}>
        <div className="mx-auto max-w-[812px] px-4">
          <h2 className={h2Cls}>Before you buy</h2>
          <div className="mt-7 flex flex-col gap-2.5">
            {faqs.map(([q, a], i) => (
              <details key={q} open={i === 0} className="group rounded-xl bg-card">
                <summary
                  className={`flex cursor-pointer list-none items-center justify-between gap-5 rounded-xl px-5 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden ${focusRing}`}
                >
                  {q}
                  <Plus
                    aria-hidden="true"
                    className="size-5 shrink-0 text-primary transition-transform group-open:rotate-45"
                  />
                </summary>
                <p className="text-pretty pb-5 pl-5 pr-14 text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-5 text-[17px] text-muted-foreground">
            Another question? Ask us on{" "}
            <a
              href={BRAND.contact.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={linkCls}
            >
              Telegram
            </a>
            .
          </p>
        </div>
      </section>

      {/* Cancels the footer's top margin so the band sits on the footer. */}
      <section className="-mb-24 bg-mint py-[clamp(3.5rem,6.6vw,5.5rem)] text-mint-foreground">
        <div className={`${wrapCls} flex flex-wrap items-center justify-between gap-x-12 gap-y-7`}>
          <h2 className="flex-[1_1_min(520px,100%)] text-balance font-display text-[clamp(2.6rem,6.2vw,5.1rem)] font-semibold leading-[0.98] tracking-[-0.042em]">
            Start at the top, then compare
          </h2>
          <a
            href={ranked.length > 0 ? "#ranking" : "/tools"}
            className="inline-flex min-h-14 items-center rounded-lg bg-mint-foreground px-7 text-[17px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-mint"
          >
            {ranked.length > 0 ? "See the ranking" : "Browse all tools"}
          </a>
        </div>
      </section>
    </>
  );
}
