import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  OfferListPage,
  OfferListPending,
  OfferListError,
  offerListLoader,
} from "@/components/OfferPages";
import { offerListHead } from "@/lib/offers";

export const Route = createFileRoute("/ea-bundles/")({
  beforeLoad: () => { throw notFound(); },
  loader: offerListLoader("bundle"),
  head: () => offerListHead("bundle"),
  pendingComponent: () => <OfferListPending type="bundle" />,
  errorComponent: ({ error }) => <OfferListError type="bundle" error={error as Error} />,
  component: () => <OfferListPage type="bundle" />,
});
