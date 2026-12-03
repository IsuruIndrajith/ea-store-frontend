import { createFileRoute, notFound } from "@tanstack/react-router";
import { OfferDetailPage, OfferListError, offerDetailLoader } from "@/components/OfferPages";
import { OfferDetailSkeleton } from "@/components/OfferDetailSkeleton";
import { offerDetailHead, OFFER_PAGES_ENABLED } from "@/lib/offers";

export const Route = createFileRoute("/ea-bundles/$slug")({
  beforeLoad: () => {
    if (!OFFER_PAGES_ENABLED) throw notFound();
  },
  loader: offerDetailLoader("bundle"),
  head: ({ loaderData }) => (loaderData ? offerDetailHead("bundle", loaderData) : {}),
  errorComponent: ({ error }) => <OfferListError type="bundle" error={error as Error} />,
  pendingComponent: OfferDetailSkeleton,
  component: Page,
});

function Page() {
  return <OfferDetailPage type="bundle" offer={Route.useLoaderData()} />;
}
