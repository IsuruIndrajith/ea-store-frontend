import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { NAV_ITEMS } from "@/config/nav";
import { buildNavItems } from "@/lib/nav-api";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  // The `/$` category splat must never shadow a static route (spec P1.10 R4).
  it.each([
    ["/tools", "/tools"],
    ["/cart", "/cart"],
    ["/account", "/account"],
    ["/shop", "/shop"],
    ["/pairs/xauusd", "/pairs/$pair"],
    ["/product/some-ea", "/product/$slug"],
    ["/setting-reviews", "/setting-reviews/"],
    ["/blog/some-review", "/blog/$slug"],
    ["/category/some-cat", "/category/$slug"],
    ["/about-us", "/about-us"],
    ["/contact-us", "/contact-us"],
    ["/privacy-policy", "/privacy-policy"],
    ["/terms-and-conditions", "/terms-and-conditions"],
    ["/refund-and-returns-policy", "/refund-and-returns-policy"],
    ["/dmca-policy", "/dmca-policy"],
    ["/forex-ea/mt5", "/$"],
    ["/myfxbook-ea", "/$"],
  ])("resolves %s to %s", (path, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(routeId);
  });
});

describe("buildNavItems", () => {
  const cat = (slug: string, path: string, name: string, parent: string | null = null) =>
    ({ slug, path, name, parent_slug: parent, heading: null, intro: null, meta_title: null, meta_description: null, sort_order: 1, product_count: 0 });

  it("keeps the seed when the API is unavailable", () => {
    expect(buildNavItems(NAV_ITEMS, null, null)).toEqual(
      NAV_ITEMS.map((i) => (i.href === "/best-selling" ? { ...i, hidden: true } : i)),
    );
  });

  it("takes labels and children from the API and hides what it no longer lists", () => {
    const items = buildNavItems(
      NAV_ITEMS,
      [cat("forex-ea", "forex-ea", "Forex EA"), cat("forex-ea-mt5", "forex-ea/mt5", "MT5 Renamed", "forex-ea"), cat("source-code", "source-code", "Source Code EA")],
      [{ slug: "usdjpy", symbol: "USDJPY", heading: null, intro: null, meta_title: null, meta_description: null, sort_order: 1, product_count: 0 }],
    );
    const by = (label: string) => items.find((i) => i.label === label);
    expect(by("Forex EA")?.children).toEqual([{ label: "MT5 Renamed", href: "/forex-ea/mt5" }]);
    expect(by("Source Code EA")?.href).toBe("/source-code");
    expect(by("Currency Pairs")?.children).toEqual([{ label: "USDJPY", href: "/pairs/usdjpy" }]);
    expect(by("Myfxbook EA")?.hidden).toBe(true);
    expect(by("All Tools")?.href).toBe("/tools");
    expect(by("About Us")?.hidden).toBeFalsy();
    expect(by("Contact Us")?.hidden).toBeFalsy();
  });

  it("keeps static Membership and EA Bundle items visible with categories loaded", () => {
    const items = buildNavItems(NAV_ITEMS, [cat("forex-ea", "forex-ea", "Forex EA")], null);
    const m = items.find((i) => i.href === "/memberships");
    const b = items.find((i) => i.href === "/ea-bundles");
    expect(m?.hidden).toBeFalsy();
    expect(b?.hidden).toBeFalsy();
  });
});
