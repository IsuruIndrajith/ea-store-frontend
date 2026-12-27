import { test, expect } from "@playwright/test";

// Needs the site and the store API. Read-only: it never follows a buy link or signs in.
const CART = [
  { slug: "gold-breakout-pro-mt5", qty: 1 },
  { slug: "hedgehog-mt5", qty: 9 },
];

test("shop: search and filters change the URL and keep each other", async ({ page }) => {
  await page.goto("/tools");
  await expect(page.getByTestId("risk-warning").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Platform", { exact: true }).selectOption("MT5");
  await expect(page).toHaveURL(/platform=MT5/);
  await page.getByLabel("Search by name").fill("hedgehog");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/platform=MT5.*q=hedgehog|q=hedgehog.*platform=MT5/);
  await expect(page.getByTestId("product-card")).toHaveCount(1);
  await page.getByLabel("Search by name").fill("zzzz");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByTestId("listing-empty")).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByTestId("listing-grid")).toBeVisible();
});

test("ranking opens a live result, sort goes into the URL", async ({ page }) => {
  await page.goto("/live-signal-ea");
  await page.waitForLoadState("networkidle");
  await page.getByTestId("sort-select").selectOption("drawdown");
  await expect(page).toHaveURL(/sort=drawdown/);
  await page
    .getByTestId("ranking-row")
    .first()
    .getByRole("link", { name: /Full result/ })
    .click();
  await expect(page.getByTestId("score-breakdown")).toBeVisible();
  await expect(page.getByTestId("risk-warning").first()).toBeVisible();
});

test("product: risk warning sits by the buy button and questions open", async ({ page }) => {
  await page.goto("/product/gold-breakout-pro-mt5");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  const buy = await page.getByTestId("buy-button").first().boundingBox();
  const risk = await page.getByTestId("risk-warning").first().boundingBox();
  expect(risk!.y - (buy!.y + buy!.height)).toBeLessThan(40);
  const question = page.getByRole("button", { name: /What platform/ });
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
});

test("guide: the risk filter shortens the list of inputs", async ({ page }) => {
  await page.goto("/setting-reviews/gold-breakout-pro-mt5-settings");
  await page.waitForLoadState("networkidle");
  const rows = page.getByTestId("guide-input");
  const all = await rows.count();
  await page.getByRole("button", { name: "Only lot size, stops and risk" }).click();
  expect(await rows.count()).toBeLessThan(all);
  await expect(rows.filter({ hasText: "MagicNumber" })).toHaveCount(0);
});

test("guides: search by name", async ({ page }) => {
  await page.goto("/setting-reviews");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Find your EA").fill("hedgehog");
  await expect(page.getByTestId("guide-row")).toHaveCount(1);
  await page.getByLabel("Find your EA").fill("zzzz");
  await expect(page.getByText("No guide for that name yet")).toBeVisible();
});

test("cart: quantity stops at 10, lines can be removed", async ({ page }) => {
  await page.addInitScript((c) => {
    if (!localStorage.getItem("ea-store-cart"))
      localStorage.setItem("ea-store-cart", JSON.stringify(c));
  }, CART);
  await page.goto("/cart");
  const more = page.getByRole("button", { name: /^One more Hedgehog/ });
  await more.click();
  await expect(more).toBeDisabled();
  await page.getByRole("button", { name: /^Remove Hedgehog/ }).click();
  await expect(page.getByTestId("cart-line")).toHaveCount(1);
  await page.getByRole("button", { name: /^Remove/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your cart is empty");
});

test("contact and account forms switch", async ({ page }) => {
  await page.goto("/contact-us");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Installing an EA" }).click();
  await expect(page.getByText("Your platform, MT4 or MT5, and your broker")).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Create account" }).first().click();
  await expect(page.getByLabel("Confirm password")).toBeVisible();
});

test("legal page contents jump to the section; unknown pages answer 404", async ({ page }) => {
  await page.goto("/refund-and-returns-policy");
  await page.getByRole("link", { name: "5. How refunds are paid" }).click();
  await expect(page.locator("#section-5")).toBeInViewport();
  expect((await page.goto("/no-such-page"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page is missing");
});
