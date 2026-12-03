import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  OfferListPage,
  OfferListPending,
  OfferListError,
  offerListLoader,
} from "@/components/OfferPages";
import { offerListHead, OFFER_PAGES_ENABLED } from "@/lib/offers";

export const Route = createFileRoute("/ea-bundles/")({
  beforeLoad: () => {
    if (!OFFER_PAGES_ENABLED) throw notFound();
  },
  loader: offerListLoader("bundle"),
  head: () => offerListHead("bundle"),
  pendingComponent: () => <OfferListPending type="bundle" />,
  errorComponent: ({ error }) => <OfferListError type="bundle" error={error as Error} />,
  component: () => <OfferListPage type="bundle" />,
});
