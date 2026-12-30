import { afterEach, describe, expect, it, vi } from "vitest";
import { buildSitemap, sitemapResponse } from "@/lib/sitemap";
import { applyRedirect, resetRedirectCache } from "@/lib/redirects";
import { getProduct, getSetReview } from "@/lib/api";

const T = "2026-12-03T05:44:00+00:00";
const data = [
  { type: "product", path: "/product/a", updated_at: T },
  { type: "ea_category", path: "/forex-ea/mt5", updated_at: T },
  { type: "currency_pair", path: "/pairs/eurusd", updated_at: T },
  { type: "bundle", path: "/ea-bundles/x", updated_at: T },
  { type: "membership", path: "/memberships/y", updated_at: T },
];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
afterEach(() => { vi.unstubAllGlobals(); resetRedirectCache(); });

describe("sitemap", () => {
  it("drops offers, keeps empty listings, no noindex re-adding, ISO lastmod, no /setting-reviews without reviews", () => {
    const xml = buildSitemap(data, false);
    expect(xml).toContain("<loc>https://top10ea.com/forex-ea/mt5</loc>");
    expect(xml).toContain("<loc>https://top10ea.com/</loc>");
    expect(xml).toContain("<lastmod>2026-12-03T05:44:00.000Z</lastmod>");
    expect(xml).not.toMatch(/ea-bundles|memberships|setting-reviews/);
    expect(buildSitemap(data, true)).toContain("/memberships/y");
    expect(xml).toContain("<loc>https://top10ea.com/refund-and-returns-policy</loc>");
    expect(xml).toContain("<loc>https://top10ea.com/dmca-policy</loc>");
    expect(buildSitemap([...data, { type: "set_review", path: "/setting-reviews/s", updated_at: T }], false)).toContain("/setting-reviews</loc>");
  });
  it("lists learn-more pages and the /live-signal-ea index only when there are rankings", () => {
    expect(buildSitemap(data, false)).not.toContain("/live-signal-ea");
    const xml = buildSitemap([...data, { type: "signal_ranking", path: "/live-signal-ea/a", updated_at: T }], false);
    expect(xml).toContain("<loc>https://top10ea.com/live-signal-ea</loc>");
    expect(xml).toContain("<loc>https://top10ea.com/live-signal-ea/a</loc>");
  });
  it("200 xml with cache header; 503 on API failure", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ data })));
    const ok = await sitemapResponse();
    expect(ok.headers.get("content-type")).toContain("application/xml");
    expect(ok.headers.get("cache-control")).toBe("public, max-age=900");
    vi.stubGlobal("fetch", vi.fn(async () => json({ message: "x" }, 500)));
    expect((await sitemapResponse()).status).toBe(503);
  });
});

describe("redirects", () => {
  const rows = [{ from: "/old-ea", to: "/product/a", status: 302 }, { from: "/b", to: "/c?x=1", status: 301 }];
  it("matches, keeps query, uses row status, caches 300s, GET/HEAD only", async () => {
    const f = vi.fn(async () => json({ data: rows }));
    vi.stubGlobal("fetch", f);
    const r = await applyRedirect(new Request("https://top10ea.com/old-ea?utm=1"));
    expect(r?.status).toBe(302);
    expect(r?.headers.get("location")).toBe("/product/a?utm=1");
    expect((await applyRedirect(new Request("https://top10ea.com/b?y=2")))?.headers.get("location")).toBe("/c?x=1&y=2");
    expect(await applyRedirect(new Request("https://top10ea.com/nope"))).toBeNull();
    expect(await applyRedirect(new Request("https://top10ea.com/old-ea", { method: "POST" }))).toBeNull();
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("fails open when the API is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    expect(await applyRedirect(new Request("https://top10ea.com/old-ea"))).toBeNull();
  });
});

describe("404 handling", () => {
  it("unknown slugs resolve to null (route then throws notFound)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ message: "Not found" }, 404)));
    expect(await getProduct("zzz")).toBeNull();
    expect(await getSetReview("zzz")).toBeNull();
  });
});
