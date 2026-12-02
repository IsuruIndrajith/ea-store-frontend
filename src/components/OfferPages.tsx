import { notFound, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { OfferListLayout, OfferDetailLayout } from "@/components/OfferLayouts";
import { OFFER_BASE, type OfferType } from "@/components/OfferCard";
import { OFFER_TEXT, offerQuery, offersQuery } from "@/lib/offers";

export const offerListLoader =
  (type: OfferType) =>
  async ({
    context,
  }: {
    context: { queryClient: import("@tanstack/react-query").QueryClient };
  }) => {
    await context.queryClient.ensureQueryData(offersQuery(type));
  };

export const offerDetailLoader =
  (type: OfferType) =>
  async ({
    context,
    params,
  }: {
    context: { queryClient: import("@tanstack/react-query").QueryClient };
    params: { slug: string };
  }) => {
    const o = await context.queryClient.ensureQueryData(offerQuery(type, params.slug));
    if (!o) throw notFound();
    return o;
  };

const crumbs = (type: OfferType) => [
  { label: "Home", href: "/" },
  { label: OFFER_TEXT[type].heading, href: OFFER_BASE[type] },
];

export function OfferListPending({ type }: { type: OfferType }) {
  return (
    <OfferListLayout
      type={type}
      {...OFFER_TEXT[type]}
      breadcrumbs={crumbs(type)}
      offers={[]}
      state="loading"
    />
  );
}

export function OfferListError({ type, error }: { type: OfferType; error: Error }) {
  const router = useRouter();
  return (
    <OfferListLayout
      type={type}
      {...OFFER_TEXT[type]}
      breadcrumbs={crumbs(type)}
      offers={[]}
      state="error"
      errorMessage={error.message}
      onRetry={() => router.invalidate()}
    />
  );
}

export function OfferListPage({ type }: { type: OfferType }) {
  const { data } = useSuspenseQuery(offersQuery(type));
  return (
    <OfferListLayout type={type} {...OFFER_TEXT[type]} breadcrumbs={crumbs(type)} offers={data} />
  );
}

export function OfferDetailPage({
  type,
  offer,
}: {
  type: OfferType;
  offer: Parameters<typeof OfferDetailLayout>[0]["offer"];
}) {
  return <OfferDetailLayout offer={offer} breadcrumbs={[...crumbs(type), { label: offer.name }]} />;
}
