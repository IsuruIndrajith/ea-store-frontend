import { BRAND } from "@/config/brand";

export const SITE_ORIGIN = `https://${BRAND.domain}`;

const clip = (s: string, n = 160) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);

/** Head tags for a listing page (spec P1.7). `page` > 1 adds `?page=N` to the canonical. */
export function listingHead(o: {
  title: string;
  description: string;
  path: string;
  page?: number;
  noindex?: boolean;
  /** Canonical ignores `page` (filtered /tools). */
  canonicalIgnoresPage?: boolean;
}) {
  const page = o.page && o.page > 1 ? o.page : 1;
  const title = `${page > 1 ? `${o.title} - Page ${page}` : o.title} — ${BRAND.name}`;
  const url = `${SITE_ORIGIN}${o.path}${page > 1 && !o.canonicalIgnoresPage ? `?page=${page}` : ""}`;
  const description = clip(o.description);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(o.noindex ? [{ name: "robots", content: "noindex" }] : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

/** Spec P1.3: explicit heading, else "{parent} - {name}", else name. */
export const categoryHeading = (
  cat: { heading?: string | null; name: string },
  parent?: { name: string },
) => cat.heading ?? (parent ? `${parent.name} - ${cat.name}` : cat.name);

export const fallbackIntro = (heading: string) =>
  `Browse the published ${heading} reviewed on ${BRAND.name}.`;
