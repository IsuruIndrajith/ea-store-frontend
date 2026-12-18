import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SIGNAL_SORTS, signalRankingsQuery, type SignalSort } from "@/lib/api";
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
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(signalRankingsQuery(deps.sort)),
  head: () =>
    pageHead({
      title: "Live-signal Expert Advisors ranked",
      description:
        "Expert Advisors ranked by their public live-signal results: gain, drawdown, profit factor, recovery factor and track record, combined into the Top10EA Score.",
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
  return (
    <RankingsView
      rows={data}
      sort={sort ?? "score"}
      onSort={(s) => void navigate({ search: { sort: s === "score" ? undefined : s } })}
    />
  );
}
