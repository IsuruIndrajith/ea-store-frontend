import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SIGNAL_SORTS, eaCategoriesQuery, signalRankingsQuery, type SignalSort } from "@/lib/api";
import { RankingsView } from "@/components/SignalRankings";
import { ListingError, ListingPending } from "@/components/ListingView";
import { breadcrumbLd, pageHead } from "@/lib/seo";

// undefined = score, so the bare URL (the canonical) never redirects.
const parseSort = (v: unknown): SignalSort | undefined => {
  const k = SIGNAL_SORTS.find(([k]) => k === v)?.[0];
  return k === "score" ? undefined : k;
};

// Static route: wins over the `/$` category splat for /live-signal-ea.
export const Route = createFileRoute("/live-signal-ea/")({
  validateSearch: (s: Record<string, unknown>) => ({ sort: parseSort(s["sort"]) }),
  loaderDeps: ({ search }) => ({ sort: search.sort ?? "score" }),
  loader: async ({ context, deps }) => {
    const [rows, cat] = await Promise.all([
      context.queryClient.ensureQueryData(signalRankingsQuery(deps.sort)),
      // editor copy is optional: a failed categories request falls back to the defaults
      context.queryClient
        .ensureQueryData(eaCategoriesQuery())
        .then((cs) => cs.find((c) => c.path === "live-signal-ea") ?? null)
        .catch(() => null),
    ]);
    return { rows, cat };
  },
  head: ({ loaderData }) =>
    pageHead({
      title: loaderData?.cat?.meta_title ?? "Top 10 Live Signal EAs Ranked by Real Results",
      description:
        loaderData?.cat?.meta_description ??
        loaderData?.cat?.intro ??
        "See how Expert Advisors are ranked on verified live-signal gain, drawdown and profit factor, with the Top10EA Score and full signal stats for each EA.",
      path: "/live-signal-ea",
      ld: [breadcrumbLd([{ name: "Live Signal EA", path: "/live-signal-ea" }])],
    }),
  pendingComponent: () => <ListingPending heading="Live-signal Expert Advisors" />,
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
  component: Page,
});

function Page() {
  const { sort } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { data } = useSuspenseQuery(signalRankingsQuery(sort ?? "score"));
  const { cat } = Route.useLoaderData();
  return (
    <RankingsView
      rows={data}
      intro={cat?.intro ?? null}
      sort={sort ?? "score"}
      onSort={(s) => void navigate({ search: { sort: s === "score" ? undefined : s } })}
    />
  );
}
