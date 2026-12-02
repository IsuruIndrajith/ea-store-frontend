import { createFileRoute, notFound } from "@tanstack/react-router";
import {
  OfferListPage,
  OfferListPending,
  OfferListError,
  offerListLoader,
} from "@/components/OfferPages";
import { offerListHead } from "@/lib/offers";

export const Route = createFileRoute("/memberships/")({
  beforeLoad: () => { throw notFound(); },
  loader: offerListLoader("membership"),
  head: () => offerListHead("membership"),
  pendingComponent: () => <OfferListPending type="membership" />,
  errorComponent: ({ error }) => <OfferListError type="membership" error={error as Error} />,
  component: () => <OfferListPage type="membership" />,
});
