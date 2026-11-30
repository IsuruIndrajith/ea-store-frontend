/**
 * Golden Path E2E — Stage 7
 *
 * All tests are skipped with test.skip() — requires live services:
 *   - ea-store running on http://127.0.0.1:9000
 *   - ea-store-frontend running on http://localhost:8080
 *   - "QA Test EA 001" published and active in the store (slug: qa-test-ea-001-v10)
 *
 * To run manually:
 *   npx playwright test tests/e2e/golden-path.spec.ts
 *
 * NOTE: Playwright is NOT in package.json. Install first:
 *   npm install -D @playwright/test
 *   npx playwright install chromium
 */

import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:8080";
const PRODUCT_SLUG = "qa-test-ea-001-v10";
const PRODUCT_URL = `${BASE_URL}/product/${PRODUCT_SLUG}`;

// ─── Homepage load ───────────────────────────────────────────────────────────

test.skip(
  true,
  "requires live services — run manually after publishing QA Test EA 001"
);

test("homepage lists QA Test EA 001 after publish", async ({ page }) => {
  await page.goto(BASE_URL);
  await expect(page.locator("text=QA Test EA 001")).toBeVisible();
});

test("product page /product/qa-test-ea-001-v10 renders edited content", async ({
  page,
}) => {
  await page.goto(PRODUCT_URL);
  // h1 contains the product name
  await expect(page.locator("h1")).toContainText("QA Test EA 001");
  // Description tab is visible (default active)
  await expect(page.locator("text=Description")).toBeVisible();
});

test("product page title matches meta_title from API", async ({ page }) => {
  await page.goto(PRODUCT_URL);
  // TanStack Start sets <title> via route head()
  const title = await page.title();
  expect(title).toContain("QA Test EA 001");
  expect(title).toContain("ForexEA360");
});

test("product page meta description is set", async ({ page }) => {
  await page.goto(PRODUCT_URL);
  const desc = await page
    .locator('meta[name="description"]')
    .getAttribute("content");
  expect(desc).toBeTruthy();
  expect((desc ?? "").length).toBeGreaterThan(10);
});

test("product page has zero console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(PRODUCT_URL);
  await page.waitForLoadState("networkidle");
  expect(errors).toHaveLength(0);
});

test("product page Open Graph tags are present", async ({ page }) => {
  await page.goto(PRODUCT_URL);
  const ogTitle = await page
    .locator('meta[property="og:title"]')
    .getAttribute("content");
  const ogDesc = await page
    .locator('meta[property="og:description"]')
    .getAttribute("content");
  const ogType = await page
    .locator('meta[property="og:type"]')
    .getAttribute("content");
  expect(ogTitle).toBeTruthy();
  expect(ogDesc).toBeTruthy();
  expect(ogType).toBe("product");
});

test("404 page shown for unknown slug", async ({ page }) => {
  await page.goto(`${BASE_URL}/product/this-slug-does-not-exist-xyzzy`);
  await expect(page.locator("text=Product not found")).toBeVisible();
});

test("homepage x20 reload stress — no errors", async ({ page }) => {
  // shortcut: 20 hard reloads in a single browser context; real multi-tab stress needs load-testing tools
  for (let i = 0; i < 20; i++) {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.reload();
    await page.waitForLoadState("networkidle");
    expect(errors).toHaveLength(0);
  }
});

test("GET /sitemap.xml returns 200", async ({ request }) => {
  // SSR sitemap not found in route files — this test expected to FAIL (gap finding)
  const response = await request.get(`${BASE_URL}/sitemap.xml`);
  expect(response.status()).toBe(200);
});
