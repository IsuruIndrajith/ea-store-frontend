import { createFileRoute } from "@tanstack/react-router";
import { OfferDetailPage, OfferListError, offerDetailLoader } from "@/components/OfferPages";
import { offerDetailHead } from "@/lib/offers";

export const Route = createFileRoute("/ea-bundles/$slug")({
  loader: offerDetailLoader("bundle"),
  head: ({ loaderData }) => (loaderData ? offerDetailHead("bundle", loaderData) : {}),
  errorComponent: ({ error }) => <OfferListError type="bundle" error={error as Error} />,
  component: Page,
});

function Page() {
  return <OfferDetailPage type="bundle" offer={Route.useLoaderData()} />;
}
