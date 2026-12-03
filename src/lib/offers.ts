import { queryOptions } from "@tanstack/react-query";
import { ApiError, apiRequest, GET_RETRIES } from "@/lib/api";
import { OFFER_BASE, type OfferListItem, type OfferType } from "@/components/OfferCard";
import type { OfferDetail } from "@/components/OfferLayouts";
import { listingHead } from "@/lib/seo";

/** Single switch: offer routes 404, home hides offers, sitemap omits them while false. */
export const OFFER_PAGES_ENABLED = false;

const API_BASE: Record<OfferType, string> = { membership: "/memberships", bundle: "/bundles" };

async function get<T>(path: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await apiRequest<T>(path);
    } catch (e) {
      if ((e instanceof ApiError && e.status < 500) || attempt >= GET_RETRIES) throw e;
      await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
    }
  }
}

export async function getOffers(type: OfferType): Promise<OfferListItem[]> {
  return (await get<{ data: OfferListItem[] }>(API_BASE[type])).data;
}

/** null = 404 (unknown, unpublished or wrong type). */
export async function getOffer(type: OfferType, slug: string): Promise<OfferDetail | null> {
  try {
    return (await get<{ data: OfferDetail }>(`${API_BASE[type]}/${encodeURIComponent(slug)}`)).data;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export const offersQuery = (type: OfferType) =>
  queryOptions({ queryKey: ["offers", type], queryFn: () => getOffers(type), staleTime: 60_000 });
export const offerQuery = (type: OfferType, slug: string) =>
  queryOptions({
    queryKey: ["offer", type, slug],
    queryFn: () => getOffer(type, slug),
    staleTime: 60_000,
  });

export const OFFER_TEXT: Record<OfferType, { heading: string; intro: string }> = {
  membership: {
    heading: "Memberships",
    intro: "Membership plans that give you access to a set of Expert Advisors.",
  },
  bundle: {
    heading: "EA Bundles",
    intro: "Curated bundles of Expert Advisors, grouped so you can review them together.",
  },
};

export const offerListHead = (type: OfferType) =>
  listingHead({
    title: OFFER_TEXT[type].heading,
    description: OFFER_TEXT[type].intro,
    path: OFFER_BASE[type],
  });

export const offerDetailHead = (type: OfferType, o: OfferDetail) =>
  listingHead({
    title: o.meta_title ?? o.name,
    description:
      o.meta_description ??
      o.short_description ??
      `${o.name} on the ${OFFER_TEXT[type].heading} page.`,
    path: `${OFFER_BASE[type]}/${o.slug}`,
  });

export const offerSitemapPaths = (type: OfferType, offers: OfferListItem[]) =>
  OFFER_PAGES_ENABLED
    ? [OFFER_BASE[type], ...offers.map((o) => `${OFFER_BASE[type]}/${encodeURIComponent(o.slug)}`)]
    : [];
