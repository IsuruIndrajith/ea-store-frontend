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

import { ldScript } from "@/lib/seo";
import { applyRedirect, resetRedirectCache } from "@/lib/redirects";

describe("trailing-slash redirect never leaves the site", () => {
  it.each(["//evil.com/", "///evil.com/", "/" + String.fromCharCode(92) + "evil.com/", "/%2F%2Fevil.com/", "//", "///"])("%s", (p) => {
    const loc = trailingSlashRedirect(new Request(`https://top10ea.com${p}`))?.headers.get("location") ?? "/";
    expect(loc.startsWith("/")).toBe(true);
    expect(loc.startsWith("//")).toBe(false);
    expect(new URL(loc, "https://top10ea.com").origin).toBe("https://top10ea.com");
  });
  it("plain slash still 301s", () => {
    expect(trailingSlashRedirect(new Request("https://top10ea.com/tools/?a=1"))?.headers.get("location")).toBe("/tools?a=1");
  });
});

describe("ldScript escaping", () => {
  it("escapes </script> and still parses back", () => {
    const o = { name: "A</script><script>alert(1)</script> & " + String.fromCharCode(0x2028) + "" };
    const c = ldScript(o).children;
    expect(c).not.toMatch(/[<>&]/);expect(c).not.toContain(String.fromCharCode(0x2028));
    expect(JSON.parse(c)).toEqual(o);
  });
});

describe("pageHead title and robots", () => {
  const t = (title: string) => pageHead({ title, description: "d", path: "/x" }).meta[0];
  it("suffix rules", () => {
    expect(t("Top10EA Picks")).toEqual({ title: "Top10EA Picks | Top10EA" });
    expect(t("X | Top10EA")).toEqual({ title: "X | Top10EA" });
    expect(t("X Review - Top10EA")).toEqual({ title: "X Review - Top10EA" });
  });
  it("nofollow noindex", () => {
    vi.stubEnv("VITE_SITE_ENV", "production");
    const r = (n: boolean | "nofollow") =>
      pageHead({ title: "a", description: "d", path: "/x", noindex: n }).meta.find((m) => "name" in m && m.name === "robots");
    expect(r("nofollow")).toEqual({ name: "robots", content: "noindex, nofollow" });
    expect(r(true)).toEqual({ name: "robots", content: "noindex, follow" });
    vi.unstubAllEnvs();
  });
});

describe("redirect targets fail open", () => {
  afterEach(() => { resetRedirectCache(); vi.unstubAllGlobals(); });
  const run = async (to: string) => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: [{ from: "/old", to, status: 301 }] }), { headers: { "content-type": "application/json" } })));
    return applyRedirect(new Request("https://top10ea.com/old"));
  };
  it.each(["//evil.com", "/" + String.fromCharCode(92) + "evil.com", "/a" + String.fromCharCode(13, 10) + "Set-Cookie: x=1", "/caf" + String.fromCharCode(0x4e2d)])("skips %j", async (to) => {
    expect(await run(to)).toBeNull();
  });
  it("strips trailing slash target", async () => {
    expect((await run("/x/?a=1"))?.headers.get("location")).toBe("/x?a=1");
  });
});
