/**
 * Negative and Resilience E2E tests
 *
 * All tests are marked skip — requires live services.
 * Install Playwright first (not in package.json):
 *   npm install -D @playwright/test
 *   npx playwright install chromium
 *
 * @axe-core/playwright is NOT in package.json — accessibility tests are noted as a gap.
 */

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:8080";
const PRODUCT_SLUG = "qa-test-ea-001-v10";

test.skip(true, "requires live services — run manually");

// ─── Homepage x20 reload — zero console errors ───────────────────────────────

test("homepage x20 reload — zero console errors", async ({ page }) => {
  for (let i = 0; i < 20; i++) {
    const errors: string[] = [];
    const handler = (msg: import("@playwright/test").ConsoleMessage) => {
      if (msg.type() === "error") errors.push(msg.text());
    };
    page.on("console", handler);
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    page.off("console", handler);
    expect(errors, `Reload #${i + 1} had console errors`).toHaveLength(0);
  }
});

// ─── Backend 500 — HomeError component shown ─────────────────────────────────

test("backend 500 — HomeError component is shown", async ({ page }) => {
  // Intercept the /api/products call and return 500
  await page.route("**/api/products", (route) =>
    route.fulfill({ status: 500, body: JSON.stringify({ message: "Server error" }) })
  );
  await page.goto(BASE_URL);
  await expect(page.locator("text=Store backend not reachable")).toBeVisible();
  await expect(page.locator("button", { hasText: "Refresh" })).toBeVisible();
});

// ─── Slow backend — loading state shown, page eventually renders ─────────────

test("slow backend 3s delay — page eventually renders", async ({ page }) => {
  await page.route("**/api/products", async (route) => {
    await new Promise((r) => setTimeout(r, 3000));
    await route.continue();
  });
  await page.goto(BASE_URL);
  // Page should still render within Playwright's 30s default timeout
  await expect(page.locator("h1")).toBeVisible({ timeout: 15000 });
});

// ─── Mobile 375×812 — no horizontal scroll ───────────────────────────────────

test("mobile 375x812 — homepage has no horizontal scroll", async ({
  browser,
}) => {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto(BASE_URL);
  const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
  const clientWidth = await page.evaluate(() => document.body.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2); // 2px tolerance
  await page.close();
});

test("mobile 375x812 — product page has no horizontal scroll", async ({
  browser,
}) => {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto(`${BASE_URL}/product/${PRODUCT_SLUG}`);
  const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
  const clientWidth = await page.evaluate(() => document.body.clientWidth);
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth + 2);
  await page.close();
});

// ─── Desktop 1280×800 ────────────────────────────────────────────────────────

test("desktop 1280x800 — homepage renders correctly", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(BASE_URL);
  await expect(page.locator("h1")).toBeVisible();
  await page.close();
});

// ─── Unknown slug → 404 page, not JS crash ────────────────────────────────────

test("unknown slug → notFoundComponent shown, no JS crash", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(`${BASE_URL}/product/this-slug-does-not-exist-xyzzy`);
  await expect(page.locator("text=Product not found")).toBeVisible();
  expect(errors).toHaveLength(0);
});

// ─── EA with no images — no broken-image JS errors ───────────────────────────

test("EA with no images — no broken-image JS errors", async ({ page }) => {
  // Intercept product API to return product with empty images
  await page.route(`**/api/products/${PRODUCT_SLUG}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: 1,
          slug: PRODUCT_SLUG,
          name: "QA Test EA 001",
          version: "v1.0",
          platform: "MT5",
          market: "XAUUSD",
          categories: ["gold-ea"],
          price: 99.0,
          sale_price: 49.0,
          growth: 0,
          drawdown: 0,
          rating: 0,
          reviews: 0,
          hue: 0,
          description: "Test description",
          short_description: null,
          meta_title: "QA Test EA 001",
          meta_description: "Test",
          features: [],
          vendor_url: null,
          myfxbook_link: null,
          thumbnail_url: null,
          extended: { images: [], faqs: [], description_md: null },
          set_review_data: null,
          set_review_slug: null,
          is_purchasable: false,
        },
      }),
    })
  );

  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto(`${BASE_URL}/product/${PRODUCT_SLUG}`);
  await expect(page.locator("h1")).toBeVisible();
  expect(errors).toHaveLength(0);
});

/*
 * GAP: @axe-core/playwright is not in package.json.
 * Accessibility (WCAG) testing requires:
 *   npm install -D @axe-core/playwright
 * Then:
 *   import AxeBuilder from '@axe-core/playwright';
 *   const results = await new AxeBuilder({ page }).analyze();
 *   expect(results.violations).toHaveLength(0);
 */
