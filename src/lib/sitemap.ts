import { SITE_ORIGIN } from "@/lib/seo";
import { apiRequest } from "@/lib/api";
import { OFFER_PAGES_ENABLED } from "@/lib/offers";

export const LEGAL_PATHS = [
  "/about-us",
  "/contact-us",
  "/privacy-policy",
  "/terms-and-conditions",
  "/refund-and-returns-policy",
  "/dmca-policy",
];

export type SitemapEntry = { type: string; path: string; updated_at: string | null };

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const newest = (xs: (string | null)[]) =>
  xs
    .filter((x): x is string => !!x)
    .sort()
    .pop() ?? null;

// shortcut: one <urlset> file; the protocol cap is 50,000 URLs. At 40,000 URLs switch to a
// sitemap index with chunked child sitemaps (/sitemap-1.xml ...).
export function buildSitemap(data: SitemapEntry[], offersEnabled = OFFER_PAGES_ENABLED): string {
  const rows = data.filter(
    (e) => offersEnabled || (e.type !== "bundle" && e.type !== "membership"),
  );
  const ofType = (t: string) => rows.filter((e) => e.type === t);
  const stat = (path: string, types: string[]) => ({
    type: "static",
    path,
    updated_at: newest(rows.filter((e) => types.includes(e.type)).map((e) => e.updated_at)),
  });
  const urls: SitemapEntry[] = [
    stat(
      "/",
      rows.map((e) => e.type),
    ),
    ...(ofType("product").length ? [stat("/tools", ["product"])] : []),
    ...(ofType("set_review").length ? [stat("/setting-reviews", ["set_review"])] : []),
    ...(ofType("signal_ranking").length ? [stat("/live-signal-ea", ["signal_ranking"])] : []),
    ...LEGAL_PATHS.map((path) => ({ type: "static", path, updated_at: null })),
    ...rows,
  ];
  const seen = new Set<string>();
  const body = urls
    .filter((u) => !seen.has(u.path) && seen.add(u.path))
    .map((u) => {
      const d = u.updated_at ? new Date(u.updated_at) : null;
      const lastmod = d && !isNaN(+d) ? `<lastmod>${d.toISOString()}</lastmod>` : "";
      return `  <url><loc>${esc(SITE_ORIGIN + u.path)}</loc>${lastmod}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export async function sitemapResponse(): Promise<Response> {
  try {
    const { data } = await apiRequest<{ data: SitemapEntry[] }>("/sitemap");
    return new Response(buildSitemap(data), {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=900",
      },
    });
  } catch (error) {
    console.error("sitemap.xml failed", error);
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: { "Retry-After": "300" },
    });
  }
}
