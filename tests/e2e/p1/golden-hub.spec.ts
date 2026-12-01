import { test, expect } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { HUB, PW, SHOTS } from "./env";

test.describe.configure({ mode: "serial" });

async function login(page, email = "qa-hubadmin@example.test", pw = PW) {
  await page.goto(`${HUB}/admin/login`);
  await page.waitForLoadState("networkidle");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(pw);
  await page.getByRole("button", { name: /sign in/i }).click();
}

test("G0 hub login: logged-out redirect, wrong password, valid", async ({ page }) => {
  const r = await page.goto(`${HUB}/admin/eas`);
  expect(page.url()).toContain("/admin/login");
  await login(page, "qa-hubadmin@example.test", "wrong-pass");
  await expect(page.getByText(/credentials do not match|These credentials/i)).toBeVisible();
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await page.screenshot({ path: `${SHOTS}/qa-p1-g0-hub-login.png` });
});

test("G1+G2 create QA Test EA 001, tick MT5 + XAUUSD, reload", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await page.goto(`${HUB}/admin/eas/create`);
  await page.locator('input[id="form.name"]').fill("QA Test EA 001");
  await page.locator('input[id="form.version"]').fill("v1.0");
  await page.locator('input[id="form.platform"]').fill("MT5");
  await page.locator('input[id="form.checkout_product_id"]').fill("1261");
  // tick Forex EA > Meta Trader 5 and XAUUSD
  await page.getByText("Forex EA", { exact: true }).locator("xpath=following::label[contains(.,'Meta Trader 5')][1]").click();
  await page.locator("label", { hasText: "XAUUSD" }).first().click();
  // remove the empty default Signals row (its Type is required; pre-existing behaviour)
  await page.waitForTimeout(1500);
  await page.locator('button[title="Delete"], button[aria-label="Delete"]').first().click();
  await page.waitForTimeout(1500);
  await expect(page.locator('button[title="Delete"]')).toHaveCount(0);
  // gallery image
  await page.locator('input[type="file"]').nth(2).setInputFiles(fileURLToPath(new URL("./fixtures/qa-gallery.png", import.meta.url)));
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${SHOTS}/qa-p1-g2-hub-form-before-save.png`, fullPage: true });
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await page.waitForURL(/\/admin\/eas\/\d+/, { timeout: 30000 });
  console.log("EA URL", page.url());
  await page.goto(page.url().replace(/\/?$/, "").replace(/\/edit$/, "") + "/edit");
  await page.waitForTimeout(2500);
  const checked = await page.locator('input[type="checkbox"]:checked').evaluateAll((l) => l.map((i) => i.closest("label")?.textContent?.trim()));
  console.log("CHECKED", JSON.stringify(checked));
  expect(checked.sort()).toEqual(["Meta Trader 5", "XAUUSD"]);
  await page.screenshot({ path: `${SHOTS}/qa-p1-g2-hub-form-after-reload.png`, fullPage: true });
});

export async function publish(page, { price = "4900", sale = "4900", active = true } = {}) {
  await page.goto(`${HUB}/admin/eas/1`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Publish Product Page" }).click();
  await page.getByLabel("Original price (cents)").fill(price);
  await page.getByLabel("Sale price (cents)").fill(sale);
  const toggle = page.getByLabel("List as active / visible");
  if ((await toggle.getAttribute("aria-checked")) !== String(active)) await toggle.click();
  await page.getByRole("button", { name: "Submit" }).click();
}

test("G3 publish product page to store (hub -> store sync)", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await publish(page);
  await expect(page.getByText("Product Page Published")).toBeVisible({ timeout: 20000 });
  await page.screenshot({ path: `${SHOTS}/qa-p1-g3-hub-published.png` });
});

test("G7 hub: untick MT5 + XAUUSD, save, re-publish", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await page.goto(`${HUB}/admin/eas/1/edit`);
  await page.waitForLoadState("networkidle");
  await page.locator("label", { hasText: "Meta Trader 5" }).first().click();
  await page.locator("label", { hasText: "XAUUSD" }).first().click();
  await page.getByRole("button", { name: "Save changes" }).first().click();
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({ timeout: 20000 });
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(await page.locator('input[type="checkbox"]:checked').count()).toBe(0);
  await publish(page);
  await expect(page.getByText("Product Page Published")).toBeVisible({ timeout: 20000 });
  await page.screenshot({ path: `${SHOTS}/qa-p1-g7-hub-republished.png` });
});

test("G10 hub: re-publish with List as active OFF (unpublish)", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await publish(page, { active: false });
  await expect(page.getByText("Product Page Saved as Draft")).toBeVisible({ timeout: 20000 });
});

test("G9 hub re-publish only", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await publish(page);
  await expect(page.getByText("Product Page Published")).toBeVisible({ timeout: 20000 });
});

test("G10pre hub: tick MT5 + XAUUSD again and publish active", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await page.goto(`${HUB}/admin/eas/1/edit`);
  await page.waitForLoadState("networkidle");
  await page.getByText("Forex EA", { exact: true }).locator("xpath=following::label[contains(.,'Meta Trader 5')][1]").click();
  await page.locator("label", { hasText: "XAUUSD" }).first().click();
  await page.getByRole("button", { name: "Save changes" }).first().click();
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({ timeout: 20000 });
  await publish(page);
  await expect(page.getByText("Product Page Published")).toBeVisible({ timeout: 20000 });
});
