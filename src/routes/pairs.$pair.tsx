import { createFileRoute, notFound } from "@tanstack/react-router";
import { currencyPairsQuery, optionalRankings, productsPageQuery, useRankings } from "@/lib/api";
import {
  ListingView,
  ListingPending,
  ListingError,
  SiblingChips,
  parsePage,
  pageOutOfRange,
} from "@/components/ListingView";
import { breadcrumbLd, fallbackIntro, pageHead } from "@/lib/seo";

export const Route = createFileRoute("/pairs/$pair")({
  validateSearch: (s: Record<string, unknown>) => ({ page: parsePage(s["page"]) }),
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, params, deps }) => {
    const pairs = await context.queryClient.ensureQueryData(currencyPairsQuery());
    const pair = pairs.find((p) => p.slug === params.pair);
    if (!pair) throw notFound();
    const data = await context.queryClient.ensureQueryData(
      productsPageQuery({ currency_pair: pair.slug, page: deps.page }),
    );
    if (pageOutOfRange(data, deps.page)) throw notFound();
    const rankings = await optionalRankings(context.queryClient);
    return {
      pair,
      data,
      rankings,
      page: deps.page,
      siblings: pairs
        .filter((p) => p.product_count > 0 || p.slug === pair.slug)
        .map((p) => ({ label: p.symbol, href: `/pairs/${p.slug}` })),
    };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return {};
    const { pair, data, page } = loaderData;
    const heading = pair.heading ?? pair.symbol;
    return pageHead({
      title: pair.meta_title ?? heading,
      description: pair.meta_description ?? pair.intro ?? fallbackIntro(heading),
      path: `/pairs/${params.pair}`,
      ...(page ? { page } : {}),
      ld: [breadcrumbLd([{ name: heading, path: `/pairs/${params.pair}` }])],
    });
  },
  pendingComponent: () => <ListingPending heading="Currency pair" />,
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
  component: PairPage,
});

function PairPage() {
  const { pair, data, rankings: loaded, siblings } = Route.useLoaderData();
  const rankings = useRankings(loaded);
  const base = `/pairs/${pair.slug}`;
  return (
    <ListingView
      heading={pair.heading ?? pair.symbol}
      intro={pair.intro ?? `Trading tools that list ${pair.symbol} as a supported pair.`}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Currency Pairs" },
        { label: pair.symbol },
      ]}
      data={data}
      rankings={rankings}
      heroExtra={<SiblingChips label="Currency pairs" items={siblings} current={base} />}
      buildHref={(n) => (n > 1 ? `${base}?page=${n}` : base)}
    />
  );
}
