// A-05 homepage. Run: npx playwright test -c <config> (web :8080, store :9000).
import { test, expect } from "@playwright/test";

const API = "http://127.0.0.1:9000/api";
const slugs = async (r: import("@playwright/test").APIRequestContext, q: string) =>
  ((await (await r.get(`${API}/products?${q}`)).json()).data as { slug: string }[]).map((p) => p.slug);

test("homepage wiring @1280", async ({ page, request }, info) => {
  const mql: string[] = [];
  page.on("request", (r) => /mql5/i.test(r.url()) && mql.push(r.url()));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/", { waitUntil: "networkidle" });

  const ranking = ((await (await request.get(`${API}/signal-rankings?sort=score`)).json()).data as {
    product: { slug: string; name: string };
    max_drawdown_pct: number | null;
    score: number | null;
  }[]).filter((r) => r.score != null).slice(0, 10); // no score, no place
  const rows = page.getByTestId("home-ranking-row").locator("h3");
  await expect(rows).toHaveText(ranking.map((r) => r.product.name));
  await expect(page.getByTestId("home-step")).toHaveCount(ranking.length);

  await page.getByRole("button", { name: "Max DD" }).click();
  await expect(rows.first()).toHaveText(
    [...ranking].sort((x, y) => (x.max_drawdown_pct ?? 999) - (y.max_drawdown_pct ?? 999))[0]!.product.name,
  );

  const latest = await page
    .getByTestId("home-latest")
    .locator('a[href^="/product/"]')
    .evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(latest).toEqual((await slugs(request, "sort=newest&per_page=4")).map((x) => `/product/${x}`));

  // The admin's order, first 5; no section while the category is off or empty.
  const best = await slugs(request, "ea_category=best-selling&per_page=5");
  await expect(page.getByTestId("home-best-selling").locator("h3 a")).toHaveCount(best.length);
  for (const [i, s] of best.entries())
    await expect(page.getByTestId("home-best-selling").locator("h3 a").nth(i)).toHaveAttribute("href", `/product/${s}`);

  for (const id of ["home-ranking", "home-low-drawdown", "home-latest"])
    await expect(page.getByTestId(id).getByTestId("risk-warning")).toBeVisible();

  await page.getByLabel("Search tools by name").fill("zzzz");
  await expect(page.getByTestId("home-finder").getByRole("status")).toContainText("No tool matches");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The top 10 forex EAs, ranked by live results");
  expect(mql).toEqual([]);
  await page.screenshot({ path: info.outputPath("home-1280.png"), fullPage: true });
});

test("homepage @375 no horizontal scroll", async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.screenshot({ path: info.outputPath("home-375.png"), fullPage: true });
});

test("the ranking from the server never disappears while the page starts", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { gone: boolean };
    let seen = false;
    w.gone = false;
    new MutationObserver(() => {
      const shown = document.querySelector('[data-testid="home-step"]') != null;
      if (seen && !shown) w.gone = true;
      seen ||= shown;
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByTestId("home-step").first()).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { gone: boolean }).gone)).toBe(false);
});

test("theme follows the device, and the header switch is remembered", async ({ page }) => {
  const html = page.locator("html");
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(html).toHaveClass(/light/);
  await page.getByTestId("theme-toggle").click();
  await expect(html).not.toHaveClass(/light/);
  await page.reload({ waitUntil: "networkidle" });
  await expect(html).not.toHaveClass(/light/);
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
