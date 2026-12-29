import { BRAND } from "@/config/brand";

export const SITE_ORIGIN = `https://${BRAND.domain}`;

const clip = (s: string, n = 160) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);

const env = (k: string): string | undefined =>
  (import.meta.env[k] as string | undefined) ??
  (typeof process !== "undefined" ? process.env[k] : undefined);

/** Only VITE_SITE_ENV=production is indexable; everything else (staging, dev, unset) is blocked. */
export const isProdSite = () => env("VITE_SITE_ENV") === "production";
export const NOINDEX_ALL = "noindex, nofollow";
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/brand/og-default.png`;
/** The ONE place Organization sameAs comes from: comma-separated URLs in VITE_ORG_SAME_AS. */
export const orgSameAs = () =>
  (env("VITE_ORG_SAME_AS") ?? "").split(",").map((u) => u.trim()).filter(Boolean);

const abs = (u: string) => (/^https?:\/\//.test(u) ? u : `${SITE_ORIGIN}${u.startsWith("/") ? "" : "/"}${u}`);

const LD_ESC = new RegExp("[<>&" + String.fromCharCode(0x2028, 0x2029) + "]", "g"); // keeps "</script>" in content from closing the tag
export const ldScript = (o: object) => ({
  type: "application/ld+json",
  children: JSON.stringify(o).replace(LD_ESC, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`),
});

/**
 * Head tags for any page. Title gets " | Top10EA" (unless `rawTitle`), canonical drops the query
 * (only listing `page` > 1 is kept), robots comes from the record (`robots`, missing = index).
 */
export function pageHead(o: {
  title: string;
  description: string;
  path: string;
  page?: number | undefined;
  noindex?: boolean | "nofollow" | undefined;
  /** Record's robots value, e.g. "noindex,follow". Missing = index. */
  robots?: string | null | undefined;
  /** Canonical ignores `page` (filtered /tools). */
  canonicalIgnoresPage?: boolean | undefined;
  image?: string | null | undefined;
  type?: "website" | "article" | "product" | undefined;
  /** Use `title` as is (home). */
  rawTitle?: boolean | undefined;
  ld?: object[] | null | undefined;
}) {
  const page = o.page && o.page > 1 ? o.page : 1;
  const base = page > 1 ? `${o.title} - Page ${page}` : o.title;
  const title = o.rawTitle || base.toLowerCase().endsWith(BRAND.name.toLowerCase()) ? base : `${base} | ${BRAND.name}`;
  const url = `${SITE_ORIGIN}${o.path}${page > 1 && !o.canonicalIgnoresPage ? `?page=${page}` : ""}`;
  const description = clip(o.description);
  const image = abs(o.image || DEFAULT_OG_IMAGE);
  const robots = !isProdSite() ? NOINDEX_ALL : o.noindex === "nofollow" ? NOINDEX_ALL : o.noindex ? "noindex, follow" : o.robots && o.robots !== "index" ? o.robots : null;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:type", content: o.type ?? "website" },
      { property: "og:site_name", content: BRAND.name },
      { property: "og:image", content: image },
      ...(image === DEFAULT_OG_IMAGE
        ? [{ property: "og:image:width", content: "1200" }, { property: "og:image:height", content: "630" }]
        : []),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
      ...(robots ? [{ name: "robots", content: robots }] : []),
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: (o.ld ?? []).map(ldScript),
  };
}
export const listingHead = pageHead;

/** robots.txt body. Non-production blocks everything. */
export function robotsTxt(prod: boolean) {
  if (!prod) return "User-agent: *\nDisallow: /\n";
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/",
    "Disallow: /cart",
    "Disallow: /account",
    "Disallow: /internal/",
    "",
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
}

/** 301 for GET/HEAD paths with a trailing slash (root exempt); query kept byte for byte. */
export function trailingSlashRedirect(request: Request): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const { pathname, search } = new URL(request.url);
  if (pathname === "/" || !pathname.endsWith("/")) return null;
  // collapse leading slashes: "//evil.com" in Location would be a protocol-relative URL
  const to = `/${pathname.replace(/^\/+|\/+$/g, "")}`;
  return new Response(null, { status: 301, headers: { Location: `${to}${search}` } });
}

// ─── JSON-LD builders (never aggregateRating / review) ───────────────────────

export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: BRAND.name,
  url: SITE_ORIGIN,
  logo: `${SITE_ORIGIN}${BRAND.logo.src}`,
  sameAs: orgSameAs(),
});

export const websiteLd = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: BRAND.siteName,
  url: SITE_ORIGIN,
});

/** `trail` = ancestors and the page itself, in order; Home is prepended. Paths are site-relative. */
export const breadcrumbLd = (trail: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "/" }, ...trail].map((t, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: t.name,
    item: `${SITE_ORIGIN}${t.path}`,
  })),
});

export const articleLd = (a: {
  headline: string;
  path: string;
  description?: string | null | undefined;
  image?: string | null | undefined;
  datePublished?: string | null | undefined;
  dateModified?: string | null | undefined;
}) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline: a.headline,
  mainEntityOfPage: `${SITE_ORIGIN}${a.path}`,
  author: { "@type": "Organization", name: BRAND.name },
  publisher: { "@type": "Organization", name: BRAND.name },
  ...(a.description ? { description: a.description } : {}),
  ...(a.image ? { image: abs(a.image) } : {}),
  ...(a.datePublished ? { datePublished: a.datePublished } : {}),
  ...(a.dateModified ? { dateModified: a.dateModified } : {}),
});

/** Offer only with a real price and the backend's buy_url (rendered as given). */
export const productLd = (p: {
  name: string;
  description?: string | null | undefined;
  image?: string | null | undefined;
  buy_url?: string | null | undefined;
  sale_price: number;
  sku?: string | null | undefined;
}) => ({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: p.name,
  applicationCategory: "FinanceApplication",
  ...(p.description ? { description: p.description } : {}),
  ...(p.image ? { image: abs(p.image) } : {}),
  ...(p.buy_url && p.sale_price > 0
    ? {
        offers: {
          "@type": "Offer",
          url: p.buy_url,
          price: p.sale_price.toFixed(2),
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
          ...(p.sku ? { sku: p.sku } : {}),
        },
      }
    : {}),
});

/** `[text](url)`, also when the url or its title holds one pair of brackets. */
const MD_LINK = /!?\[([^\]]*)\]\((?:[^()]|\([^()]*\))*\)/g;

/** Markdown as plain text for a meta description. */
export const plain = (md?: string | null) =>
  md
    ?.replace(MD_LINK, "$1")
    .replace(/[#*_`>~|-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160) || undefined;

export const faqLd = (faqs: { question: string; answer: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.question,
    // The page shows links; structured data gets their text only. An editor can leave an answer empty.
    acceptedAnswer: { "@type": "Answer", text: (f.answer ?? "").replace(MD_LINK, "$1") },
  })),
});

/** Visible H1: trimmed SEO title when non-empty, else the fallback. */
export const pickH1 = (metaTitle: string | null | undefined, fallback: string | null | undefined) =>
  metaTitle?.trim() || fallback;

/** Spec P1.3: explicit heading, else "{parent} - {name}", else name. */
export const categoryHeading = (
  cat: { heading?: string | null | undefined; name: string },
  parent?: { name: string },
) => cat.heading ?? (parent ? `${parent.name} - ${cat.name}` : cat.name);

export const fallbackIntro = (heading: string) =>
  `Browse the published ${heading} reviewed on ${BRAND.name}.`;
