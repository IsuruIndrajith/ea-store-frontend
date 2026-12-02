// A-05 homepage. Run: npx playwright test -c <config> (web :8080, store :9000).
import { test, expect } from "@playwright/test";

const API = "http://127.0.0.1:9000/api";
const EVID = "D:/EA_FOREX/Development/Top10EA.com/ea-hub/docs/work/2026-12-homepage-redesign-reviews/evidence";
const slugs = async (r: import("@playwright/test").APIRequestContext, q: string) =>
  ((await (await r.get(`${API}/products?${q}`)).json()).data as { slug: string }[]).map((p) => p.slug);

test("homepage wiring @1280", async ({ page, request }) => {
  const mql: string[] = [];
  page.on("request", (r) => /mql5/i.test(r.url()) && mql.push(r.url()));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });

  const widget = await page
    .getByTestId("ea-widget-item")
    .evaluateAll((a) => a.map((e) => (e as HTMLAnchorElement).getAttribute("href")));
  expect(widget).toEqual((await slugs(request, "per_page=10")).map((s) => `/product/${s}`));

  const cards = await page
    .locator("section", { has: page.getByRole("heading", { name: "Top Expert Advisors" }) })
    .locator('a[href^="/product/"]')
    .evaluateAll((a) => [...new Set(a.map((e) => e.getAttribute("href")))]);
  expect(cards).toEqual((await slugs(request, "sort=newest&per_page=8")).map((s) => `/product/${s}`));

  const cats = await page
    .getByRole("navigation", { name: "Browse by category" })
    .locator("a")
    .evaluateAll((a) => a.map((e) => e.getAttribute("href")!));
  for (const h of cats) expect((await request.get(h, { baseURL: "http://127.0.0.1:8080" })).status()).toBe(200);

  await expect(page.getByText("How it works")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Top Forex EAs, Ranked and Reviewed");
  expect(mql).toEqual([]);
  await page.screenshot({ path: `${EVID}/a05-home-1280.png`, fullPage: true });
});

test("homepage @375 no horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.screenshot({ path: `${EVID}/a05-home-375.png`, fullPage: true });
});

// axe is NOT a repo dependency: set AXE_PATH to an installed @axe-core/playwright (scratchpad).
for (const w of [375, 1280]) {
  test(`axe + no NaN @${w}`, async ({ page }) => {
    test.skip(!process.env.AXE_PATH, "AXE_PATH not set");
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const AxeBuilder = (await import(process.env.AXE_PATH!)).default;
    const r = await new AxeBuilder({ page }).analyze();
    const bad = r.violations.filter((v: { impact?: string }) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v: { id: string }) => v.id)).toEqual([]);
    expect(await page.locator("body").innerText()).not.toContain("NaN");
  });
}
