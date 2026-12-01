import { test, expect } from "@playwright/test";
import { WEB } from "./env";

// BUG-6 fix 2 must not remove browser-side retries.
test.describe("rerun2 browser retry", () => {
  test("API 503 once, client-side nav to /tools recovers via retry", async ({ page }) => {
    await page.goto(`${WEB}/`);
    await page.waitForLoadState("networkidle");
    let hits = 0;
    await page.route("**/api/products*", async (route) => {
      hits++;
      if (hits === 1) return route.fulfill({ status: 503, contentType: "application/json", body: '{"message":"down"}' });
      return route.continue();
    });
    await page.locator('[data-testid="nav-desktop"] a[href="/tools"]').click();
    await expect(page.locator('[data-testid="listing-grid"]')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('[data-testid="listing-error"]')).toHaveCount(0);
    console.log("RETRY-ONCE api hits:", hits);
    expect(hits).toBeGreaterThanOrEqual(2);
  });

  test("API 503 always: browser retries 3x (4 requests) before showing error", async ({ page }) => {
    await page.goto(`${WEB}/`);
    await page.waitForLoadState("networkidle");
    let hits = 0;
    await page.route("**/api/products*", (route) => { hits++; return route.fulfill({ status: 503, contentType: "application/json", body: "{}" }); });
    const t0 = Date.now();
    await page.locator('[data-testid="nav-desktop"] button', { hasText: "Forex EA" }).hover();
    await page.locator('[data-testid="nav-desktop"] a[href="/forex-ea/mt5"]').click();
    await expect(page.locator('[data-testid="listing-error"]')).toBeVisible({ timeout: 30000 });
    console.log("RETRY-ALWAYS api hits:", hits, "error after ms:", Date.now() - t0);
    expect(hits).toBeGreaterThanOrEqual(4);
  });
});
