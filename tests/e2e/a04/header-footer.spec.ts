// A-04 header/footer/Blog. Run: npx playwright test -c <config> (needs @playwright/test outside the repo; web on WEB_URL, default :8080).
import { test, expect } from "@playwright/test";

const header = (p: import("@playwright/test").Page) => p.getByTestId("site-header");

test("logo height + sticky @375", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  const logo = header(page).locator("img").first();
  expect((await logo.boundingBox())!.height).toBeGreaterThanOrEqual(36);
  expect((await header(page).boundingBox())!.height).toBeLessThanOrEqual(80);
  expect(await header(page).evaluate((e) => getComputedStyle(e).position)).toBe("sticky");
});

test("logo height @1280 + footer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  expect((await header(page).locator("img").first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const f = page.locator("footer");
  for (const t of ["Expert Advisors", "Cart", "Account"]) await expect(f.getByRole("link", { name: t })).toBeVisible();
  for (const t of ["Setting Reviews", "Guides", "Reviews"]) await expect(f.getByRole("link", { name: t, exact: true })).toHaveCount(0);
  await expect(f.getByTestId("risk-warning")).toBeVisible();
  await expect(f).not.toContainText(/affiliate/i);
});

test("Blog dropdown keyboard @1280", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  const nav = page.getByTestId("nav-desktop");
  const blog = nav.getByRole("button", { name: "Blog" });
  await expect(blog).toBeVisible();
  await blog.focus();
  await page.keyboard.press("Enter");
  await expect(blog).toHaveAttribute("aria-expanded", "true");
  const items = blog.locator("xpath=..").locator("ul a");
  await expect(items).toHaveCount(1);
  await expect(items.first()).toHaveText("Setting Reviews");
  await expect(items.first()).toHaveAttribute("href", "/setting-reviews");
  await page.keyboard.press("Tab");
  await expect(items.first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(blog).toBeFocused();
  await expect(blog).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator('a[href^="/blog/"]')).toHaveCount(0);
});

test("Blog in mobile sheet @375", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByTestId("nav-hamburger").click();
  const panel = page.getByTestId("nav-mobile-panel");
  await panel.getByRole("button", { name: "Blog" }).click();
  const a = panel.getByRole("link", { name: "Setting Reviews" });
  await expect(a).toBeVisible();
  expect((await a.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
