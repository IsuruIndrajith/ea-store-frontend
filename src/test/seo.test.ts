import { describe, expect, it } from "vitest";
import { categoryHeading, fallbackIntro } from "@/lib/seo";

describe("categoryHeading (spec P1.3)", () => {
  const parent = { name: "Forex EA" };
  it("uses 'parent - name' when heading is null and a parent exists", () => {
    expect(categoryHeading({ heading: null, name: "Meta Trader 4" }, parent)).toBe(
      "Forex EA - Meta Trader 4",
    );
    expect(
      categoryHeading({ heading: null, name: "Meta Trader 4" }, { name: "Low Drawdown EA" }),
    ).not.toBe(categoryHeading({ heading: null, name: "Meta Trader 4" }, parent));
    expect(fallbackIntro(categoryHeading({ name: "X" }, parent))).toContain("Forex EA - X");
  });
  it("uses name without a parent", () => {
    expect(categoryHeading({ heading: null, name: "MyFxBook EA" })).toBe("MyFxBook EA");
  });
  it("explicit heading wins", () => {
    expect(categoryHeading({ heading: "Custom", name: "N" }, parent)).toBe("Custom");
  });
});

import { vi, afterEach } from "vitest";
import {
  articleLd, breadcrumbLd, organizationLd, pageHead, productLd, robotsTxt, trailingSlashRedirect,
} from "@/lib/seo";

const meta = (h: ReturnType<typeof pageHead>, k: string) =>
  h.meta.find((m) => ("name" in m && m.name === k) || ("property" in m && m.property === k)) as
    | { content: string }
    | undefined;

describe("pageHead", () => {
  afterEach(() => vi.unstubAllEnvs());
  const base = { title: "Foo", description: "d", path: "/foo" };

  it("suffixes the title, builds canonical/og/twitter, default image", () => {
    vi.stubEnv("VITE_SITE_ENV", "production");
    const h = pageHead({ ...base, page: 2 });
    expect(h.meta[0]).toEqual({ title: "Foo - Page 2 | Top10EA" });
    expect(h.links[0]!.href).toBe("https://top10ea.com/foo?page=2");
    expect(meta(h, "og:image")!.content).toBe("https://top10ea.com/brand/og-default.png");
    expect(meta(h, "twitter:image")).toBeDefined();
    expect(meta(h, "robots")).toBeUndefined();
  });
  it("rawTitle keeps home title; robots from record; noindex wins", () => {
    vi.stubEnv("VITE_SITE_ENV", "production");
    expect(pageHead({ ...base, title: "Home", rawTitle: true }).meta[0]).toEqual({ title: "Home" });
    expect(meta(pageHead({ ...base, robots: "noindex,follow" }), "robots")!.content).toBe("noindex,follow");
    expect(meta(pageHead({ ...base, noindex: true }), "robots")!.content).toBe("noindex, follow");
  });
  it("non-production is noindex, nofollow everywhere", () => {
    vi.stubEnv("VITE_SITE_ENV", "");
    expect(meta(pageHead(base), "robots")!.content).toBe("noindex, nofollow");
  });
});

describe("robots.txt / redirects", () => {
  it("prod allows, blocks private paths, lists sitemap; non-prod blocks all", () => {
    const p = robotsTxt(true);
    expect(p).toContain("Allow: /");
    expect(p).toContain("Disallow: /api/");
    expect(p).toContain("Sitemap: https://top10ea.com/sitemap.xml");
    expect(robotsTxt(false)).toBe("User-agent: *\nDisallow: /\n");
  });
  it("trailing slash 301 keeps query, root exempt", () => {
    const r = trailingSlashRedirect(new Request("https://top10ea.com/about/?a=1&b=2"))!;
    expect([r.status, r.headers.get("Location")]).toEqual([301, "/about?a=1&b=2"]);
    expect(trailingSlashRedirect(new Request("https://top10ea.com/"))).toBeNull();
    expect(trailingSlashRedirect(new Request("https://top10ea.com/x"))).toBeNull();
  });
});

describe("JSON-LD", () => {
  it("organization sameAs is [] by default", () => {
    expect(organizationLd().sameAs).toEqual([]);
  });
  it("sameAs reads VITE_ORG_SAME_AS", () => {
    vi.stubEnv("VITE_ORG_SAME_AS", "https://x.com/a, https://y.com/b");
    expect(organizationLd().sameAs).toEqual(["https://x.com/a", "https://y.com/b"]);
    vi.unstubAllEnvs();
  });
  it("breadcrumb is 1-based with Home first", () => {
    const l = breadcrumbLd([{ name: "Tools", path: "/tools" }]);
    expect(l.itemListElement.map((i) => [i.position, i.item])).toEqual([
      [1, "https://top10ea.com/"],
      [2, "https://top10ea.com/tools"],
    ]);
  });
  it("product: Offer only with price and buy_url, USD, no rating/review", () => {
    const ok = productLd({ name: "A", buy_url: "https://b/?x=1", sale_price: 49 });
    expect(ok.offers).toMatchObject({ price: "49.00", priceCurrency: "USD", url: "https://b/?x=1" });
    expect(productLd({ name: "A", buy_url: null, sale_price: 49 }).offers).toBeUndefined();
    expect(productLd({ name: "A", buy_url: "u", sale_price: 0 }).offers).toBeUndefined();
    const s = JSON.stringify([ok, articleLd({ headline: "h", path: "/p" })]);
    expect(s).not.toMatch(/aggregateRating|"review"/);
  });
});
