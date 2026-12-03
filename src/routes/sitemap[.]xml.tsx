import { createFileRoute } from "@tanstack/react-router";
import { SITE_ORIGIN } from "@/lib/seo";
import { getOffers, offerSitemapPaths, OFFER_PAGES_ENABLED } from "@/lib/offers";
import { getCurrencyPairs, getEaCategories, getProducts, getSetReviews } from "@/lib/api";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Spec P1.7: /, /tools, non-empty active leaf categories and pairs, active products, published setting
// reviews. The API only returns active/published rows. /shop is never listed.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const [cats, pairs, products, reviews, memberships, bundles] = await Promise.all([
            getEaCategories(),
            getCurrencyPairs(),
            getProducts(),
            getSetReviews(),
            OFFER_PAGES_ENABLED ? getOffers("membership") : [],
            OFFER_PAGES_ENABLED ? getOffers("bundle") : [],
          ]);
          const paths = [
            "/",
            "/tools",
            ...cats
              .filter((c) => c.product_count >= 1 && !cats.some((o) => o.parent_slug === c.slug))
              .map((c) => `/${c.path}`),
            ...pairs.filter((p) => p.product_count >= 1).map((p) => `/pairs/${p.slug}`),
            ...products.map((p) => `/product/${encodeURIComponent(p.slug)}`),
            ...reviews
              .filter((r) => r.is_published !== false)
              .map((r) => `/setting-reviews/${encodeURIComponent(r.slug)}`),
            ...offerSitemapPaths("membership", memberships),
            ...offerSitemapPaths("bundle", bundles),
          ];
          const xml =
            `<?xml version="1.0" encoding="UTF-8"?>\n` +
            `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
            [...new Set(paths)].map((p) => `  <url><loc>${esc(SITE_ORIGIN + p)}</loc></url>`).join("\n") +
            `\n</urlset>\n`;
          return new Response(xml, {
            headers: {
              "Content-Type": "application/xml; charset=utf-8",
              "Cache-Control": "public, max-age=900",
            },
          });
        } catch (error) {
          console.error("sitemap.xml failed", error);
          // A partial sitemap would silently drop URLs; ask crawlers to retry instead.
          return new Response("Sitemap temporarily unavailable", {
            status: 503,
            headers: { "Retry-After": "300" },
          });
        }
      },
    },
  },
});
