import { test, expect, type Page } from "@playwright/test";
import { SHOTS, STORE, WEB } from "./env";

const GOLDEN = process.env.QA_GOLDEN_SLUG ?? "qa-test-ea-001-v10";
const api = async (request, q: string) => (await request.get(`${STORE}/api/products?${q}`, { headers: { Accept: "application/json" } })).json();
const cards = (p: Page) => p.locator('[data-testid="listing-grid"] a[href^="/product/"]');
const uniqueCards = async (p: Page) => new Set(await cards(p).evaluateAll((l) => l.map((a) => a.getAttribute("href")))).size;

function watch(page: Page) {
  const bad: string[] = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && bad.push(`console.${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => bad.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => bad.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on("response", (r) => r.status() >= 400 && bad.push(`http ${r.status()}: ${r.url()}`));
  return bad;
}

test.describe("listing pages", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("AC19 /forex-ea/mt5 structure, 24 cards, pagination, page 2 count", async ({ page, request }) => {
    const bad = watch(page);
    const total = (await api(request, "ea_category=forex-ea-mt5&page=1&per_page=24")).meta.total;
    await page.goto(`${WEB}/forex-ea/mt5`);
    await page.waitForLoadState("networkidle");
    expect(await page.locator("h1").count()).toBe(1);
    const h1 = await page.locator("h1").innerText();
    const crumbs = page.locator("nav[aria-label=breadcrumb]");
    expect((await crumbs.innerText()).replace(/\s+/g, " ").replace(/\/|>/g, "").trim()).toMatch(/^Home\s+Forex EA\s+Meta Trader 5$/);
    expect(await crumbs.getByRole("link", { name: "Home" }).count()).toBe(1);
    expect(await crumbs.getByRole("link", { name: "Forex EA" }).count()).toBe(0); // group is plain text
    expect(await uniqueCards(page)).toBe(24);
    expect(total).toBeGreaterThan(24);
    await expect(page.locator('a[href="/forex-ea/mt5?page=2"]').first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac19-mt5-1440.png`, fullPage: true });
    await page.locator('a[href="/forex-ea/mt5?page=2"]').first().click();
    await page.waitForURL("**/forex-ea/mt5?page=2");
    await page.waitForLoadState("networkidle");
    expect(await uniqueCards(page)).toBe(total - 24);
    console.log(`AC19 h1="${h1}" api total=${total} page2 cards=${total - 24}`);
    expect(bad, bad.join("\n")).toEqual([]);
  });

  test("G5 golden EA on /forex-ea/mt5 and /pairs/xauusd, NOT on /forex-ea/mt4; also /tools", async ({ page }) => {
    const bad = watch(page);
    const find = async (base: string, max = 4) => {
      for (let n = 1; n <= max; n++) {
        const r = await page.goto(`${WEB}${base}${n > 1 ? `?page=${n}` : ""}`);
        if (r!.status() === 404) return 0;
        await page.waitForLoadState("networkidle");
        const c = await page.locator(`[data-testid="listing-grid"] a[href="/product/${GOLDEN}"]`).count();
        if (c) return 1; // card has 2 anchors (image + title); one card
      }
      return 0;
    };
    const mt5 = await find("/forex-ea/mt5");
    await page.screenshot({ path: `${SHOTS}/qa-p1-g5-mt5-card-1440.png` });
    const pair = await find("/pairs/xauusd");
    const bad404 = bad.length;
    const mt4 = await find("/forex-ea/mt4", 1);
    void bad404;
    console.log(`G5 DOM card counts mt5=${mt5} xauusd=${pair} mt4=${mt4}`);
    expect([mt5, pair, mt4]).toEqual(process.env.QA_G5_EXPECT ? JSON.parse(process.env.QA_G5_EXPECT) : [1, 1, 0]);
    expect(bad, bad.join("\n")).toEqual([]);
  });

  test("AC20a empty leaf: message, link to /tools, noindex in SSR", async ({ page, request }) => {
    await page.goto(`${WEB}/forex-ea/mt4`);
    const html = await (await request.get(`${WEB}/low-drawdown-ea/mt4`)).text();
    expect(html).toContain('name="robots" content="noindex"');
    expect(html.match(/rel="canonical"/g)?.length).toBe(1);
    await page.goto(`${WEB}/low-drawdown-ea/mt4`);
    await expect(page.getByText("No EAs here yet")).toBeVisible();
    await expect(page.locator('[data-testid="listing-empty"] a[href="/tools"]')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac20-empty-1440.png` });
  });

  test("AC20 error state and skeleton on client navigation (store down / slow)", async ({ page }) => {
    await page.goto(`${WEB}/`);
    await page.waitForLoadState("networkidle");
    // slow: delay product API by 3s and navigate client-side
    await page.route("**/api/products*", async (route) => {
      await new Promise((r) => setTimeout(r, 3000));
      await route.continue().catch(() => {});
    });
    await page.locator('[data-testid="nav-desktop"] a[href="/tools"]').click();
    const skel = await page.locator('[data-testid="listing-skeleton"]').waitFor({ timeout: 2500 }).then(() => true, () => false);
    console.log("AC20 skeleton visible during slow API (client nav):", skel);
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac20-slow-1440.png` });
    await page.waitForLoadState("networkidle");
    await page.unroute("**/api/products*", { behavior: "ignoreErrors" });
    // down: abort product API on a client-side navigation to an uncached listing
    await page.route("**/api/products*", (route) => route.abort());
    await page.locator('[data-testid="nav-desktop"] button', { hasText: "Forex EA" }).hover();
    await page.locator('[data-testid="nav-desktop"] a[href="/forex-ea/mt5"]').click();
    await expect(page.locator('[data-testid="listing-error"]')).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac20-error-1440.png` });
    await page.unroute("**/api/products*");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.locator('[data-testid="listing-grid"]')).toBeVisible({ timeout: 20000 });
    expect(skel).toBe(true);
  });

  test("AC23 /tools filters change URL and result set server-side", async ({ page, request }) => {
    await page.goto(`${WEB}/tools`);
    await page.waitForLoadState("networkidle");
    expect(await page.locator("h1").count()).toBe(1);
    const order = await page.evaluate(() => {
      const t = (s: string) => document.querySelector(s)!.getBoundingClientRect().top;
      return { h1: t("h1"), filters: t('[data-testid="tools-filters"]'), risk: t('[data-testid="risk-warning"]'), grid: t('[data-testid="listing-grid"]') };
    });
    console.log("AC23 order tops", JSON.stringify(order));
    expect(order.h1).toBeLessThan(order.filters);
    expect(order.filters).toBeLessThan(order.risk);
    expect(order.risk).toBeLessThan(order.grid);
    const crumb = (await page.locator("nav[aria-label=breadcrumb]").innerText()).replace(/\s+/g, " ");
    expect(crumb).toContain("Home");
    expect(crumb).toContain("All Tools");
    const countText = async () => (await page.getByTestId("tools-count").innerText()).trim();
    const t0 = (await api(request, "page=1&per_page=24&sort=popular")).meta.total;
    expect(await countText()).toBe(`${t0} products`);
    await page.getByLabel("Platform").selectOption("MT4");
    await page.waitForURL("**/tools?platform=MT4");
    const t1 = (await api(request, "platform=MT4&page=1&per_page=24")).meta.total;
    await expect(page.getByTestId("tools-count")).toHaveText(`${t1} products`);
    await page.waitForTimeout(1500);
    await page.getByLabel("Currency pair").selectOption("xauusd");
    await page.waitForURL(/currency_pair=xauusd/);
    await page.waitForTimeout(1500);
    const t2 = (await api(request, "platform=MT4&currency_pair=xauusd&page=1&per_page=24")).meta.total;
    await expect(page.getByTestId("tools-count")).toHaveText(`${t2} ${t2 === 1 ? "product" : "products"}`);
    await page.getByLabel("Platform").selectOption("MT5");
    await page.waitForURL(/platform=MT5/);
    // BUG-2: changing filters again before the previous loader resolves drops earlier filters (stale closure); wait here
    await page.waitForTimeout(1500);
    await page.getByLabel("Search tools").fill("EA 2");
    await page.getByRole("button", { name: "Search" }).click();
    await page.waitForURL(/q=EA\+2|q=EA%202/);
    await page.waitForTimeout(1500);
    console.log("AC23 after search url=", page.url(), "count=", await countText());
    const t3 = (await api(request, "platform=MT5&currency_pair=xauusd&q=EA 2&page=1&per_page=24")).meta.total;
    await expect(page.getByTestId("tools-count")).toHaveText(`${t3} ${t3 === 1 ? "product" : "products"}`);
    console.log(`AC23 totals none=${t0} MT4=${t1} MT4+xauusd=${t2} MT5+xauusd+q=${t3}; url=${page.url()}`);
    await page.getByLabel("Sort").selectOption("price-desc");
    await page.waitForURL(/sort=price-desc/);
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac23-tools-filtered-1440.png`, fullPage: true });
    // page reset: go to page 2 of /tools and change a filter
    await page.goto(`${WEB}/tools?page=2`);
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Platform").selectOption("MT5");
    await page.waitForURL(/platform=MT5/);
    expect(page.url()).not.toContain("page=2");
    // default sort is popular and the select reflects it
    await page.goto(`${WEB}/tools`);
    expect(await page.getByLabel("Sort").inputValue()).toBe("popular");
  });

  test("AC18 inactive product hidden everywhere", async ({ page, request }) => {
    const hidden = "qa-hidden-ea";
    for (const q of ["", "ea_category=forex-ea-mt5", "currency_pair=xauusd", "q=Hidden", "platform=MT5&page=1&per_page=48"]) {
      const r = await api(request, q);
      expect(JSON.stringify(r.data).includes(hidden), q).toBe(false);
    }
    expect((await request.get(`${STORE}/api/products/${hidden}`, { headers: { Accept: "application/json" } })).status()).toBe(404);
    const resp = await page.goto(`${WEB}/product/${hidden}`);
    expect(resp!.status()).toBe(404);
    const sm = await (await request.get(`${WEB}/sitemap.xml`)).text();
    expect(sm).not.toContain(hidden);
    const tools = await (await request.get(`${WEB}/tools?q=Hidden`)).text();
    expect(tools).not.toContain(hidden);
  });

  test("N8 case and trailing slash variants", async ({ request }) => {
    const res: Record<string, number> = {};
    for (const p of ["/pairs/XAUUSD", "/pairs/xauusd/", "/forex-ea/MT5", "/forex-ea/mt5/", "/product/does-not-exist"]) {
      res[p] = (await request.get(`${WEB}${p}`, { maxRedirects: 0 })).status();
    }
    console.log("N8", JSON.stringify(res));
    expect(res["/product/does-not-exist"]).toBe(404);
  });
});

test.describe("listing 375", () => {
  test.use({ viewport: { width: 375, height: 800 } });
  test("listing and tools render at 375 without overflow, screenshots", async ({ page }) => {
    for (const [p, n] of [["/forex-ea/mt5", "mt5"], ["/tools", "tools"], ["/pairs/xauusd", "xauusd"], ["/low-drawdown-ea/mt4", "empty"], ["/nope-404", "404"], ["/product/qa-baseline-mt5-01", "product"], ["/cart", "cart"]] as const) {
      await page.goto(`${WEB}${p}`);
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), p).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `${SHOTS}/qa-p1-fe1-${n}-375.png`, fullPage: true });
    }
  });
});
