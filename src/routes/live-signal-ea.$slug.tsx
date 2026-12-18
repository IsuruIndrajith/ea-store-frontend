import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { signalDetailQuery } from "@/lib/api";
import { DetailView } from "@/components/SignalRankings";
import { ListingError, ListingPending } from "@/components/ListingView";
import { breadcrumbLd, pageHead } from "@/lib/seo";

export const Route = createFileRoute("/live-signal-ea/$slug")({
  loader: async ({ context, params }) => {
    const d = await context.queryClient.ensureQueryData(signalDetailQuery(params.slug));
    if (!d) throw notFound();
    return d;
  },
  head: ({ loaderData: d }) => {
    if (!d) return {};
    const path = `/live-signal-ea/${d.product.slug}`;
    const name = `${d.product.name}${d.product.version ? ` v${d.product.version.replace(/^v/i, "")}` : ""}`;
    return pageHead({
      title: `${name} Live Signal Results: Gain, Drawdown & Profit Factor`,
      description: `Live-signal statistics for ${name}: gain, drawdown, profit factor, recovery factor and its Top10EA Score breakdown.`,
      path,
      robots: d.product.robots,
      image: d.product.thumbnail_url,
      ld: [
        breadcrumbLd([
          { name: "Live Signal EA", path: "/live-signal-ea" },
          { name, path },
        ]),
      ],
    });
  },
  pendingComponent: () => <ListingPending heading="Live-signal results" />,
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
  component: Page,
});

function Page() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(signalDetailQuery(slug));
  return data ? <DetailView d={data} /> : null;
}
