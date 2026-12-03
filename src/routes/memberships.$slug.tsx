import { createFileRoute, notFound } from "@tanstack/react-router";
import { OfferDetailPage, OfferListError, offerDetailLoader } from "@/components/OfferPages";
import { OfferDetailSkeleton } from "@/components/OfferDetailSkeleton";
import { offerDetailHead, OFFER_PAGES_ENABLED } from "@/lib/offers";

export const Route = createFileRoute("/memberships/$slug")({
  beforeLoad: () => {
    if (!OFFER_PAGES_ENABLED) throw notFound();
  },
  loader: offerDetailLoader("membership"),
  head: ({ loaderData }) => (loaderData ? offerDetailHead("membership", loaderData) : {}),
  errorComponent: ({ error }) => <OfferListError type="membership" error={error as Error} />,
  pendingComponent: OfferDetailSkeleton,
  component: Page,
});

function Page() {
  return <OfferDetailPage type="membership" offer={Route.useLoaderData()} />;
}
