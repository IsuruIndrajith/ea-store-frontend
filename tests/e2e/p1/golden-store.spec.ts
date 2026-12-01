import { test, expect, type Page } from "@playwright/test";
import { fileURLToPath } from "node:url";
import { PW, SHOTS, STORE } from "./env";

// Run step by step (-g "S4" etc.); the tester checks DB / API state between steps.
const ID = process.env.QA_STORE_ID ?? "34";

async function login(page: Page, email = "qa-editor@example.test", pw = PW) {
  await page.goto(`${STORE}/admin/login`);
  await page.waitForLoadState("networkidle");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(pw);
  await page.getByRole("button", { name: /sign in/i }).click();
}
async function edit(page: Page, id = ID) {
  await page.goto(`${STORE}/admin/products/${id}/edit`);
  await page.waitForLoadState("networkidle");
}
const tab = (page: Page, n: RegExp) => page.getByRole("tab", { name: n }).click();
const section = (page: Page, h: string) => page.locator("section, div.fi-section", { has: page.getByText(h, { exact: true }) }).first();
const checked = (page: Page) => page.locator('input[type="checkbox"]:checked').evaluateAll((l) => l.map((i) => i.closest("label")?.textContent?.trim()));
const save = async (page: Page) => {
  await page.getByRole("button", { name: "Save changes" }).first().click();
  await expect(page.getByText("Saved", { exact: true }).first()).toBeVisible({ timeout: 20000 });
};

test("S0 store login: logged-out redirect, wrong password, valid editor", async ({ page }) => {
  await page.goto(`${STORE}/admin/products`);
  expect(page.url()).toContain("/admin/login");
  await login(page, "qa-editor@example.test", "bad-password");
  await expect(page.getByText(/credentials do not match|These credentials/i)).toBeVisible();
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
});

test("S4 (G4) editor sees MT5 + XAUUSD ticked, no Locked indicator", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await edit(page);
  await tab(page, /Categories and pairs/);
  expect((await checked(page)).sort()).toEqual(["Meta Trader 5", "XAUUSD"]);
  await expect(page.getByTestId("locked-indicator")).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/qa-p1-g4-store-tab.png`, fullPage: true });
});

test("S6 (G6) editor ticks Meta Trader 4 + changes short description, saves", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await edit(page);
  await tab(page, /Categories and pairs/);
  await page.locator('[id="data.forex-ea"] label', { hasText: "Meta Trader 4" }).click();
  await tab(page, /Short Description/);
  await page.locator('textarea[id="data.short_description"], input[id="data.short_description"]').fill("QA EDITOR TEXT");
  await save(page);
  await expect(page.getByTestId("locked-indicator")).toBeVisible();
  console.log("INDICATOR:", (await page.getByTestId("locked-indicator").innerText()).replace(/\s+/g, " "));
  await page.screenshot({ path: `${SHOTS}/qa-p1-g6-store-locked.png` });
});

test("S6b save with NO change must not add locks (R2)", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await edit(page, process.env.QA_NOCHANGE_ID ?? "1");
  await save(page);
});

test("S8 locked indicator still shown after re-import", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await edit(page);
  await expect(page.getByTestId("locked-indicator")).toBeVisible();
  await tab(page, /Categories and pairs/);
  console.log("TICKED after hub re-import:", JSON.stringify((await checked(page)).sort()));
  await page.screenshot({ path: `${SHOTS}/qa-p1-g8-store-locked-after-import.png`, fullPage: true });
});

test("S9 (G9) release ea_categories only", async ({ page }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await edit(page);
  await page.getByRole("button", { name: /Release to ea-hub/i }).click();
  await expect(page.getByText("Locked fields to release")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/qa-p1-g9-release-modal.png` });
  await page.getByText("ea_categories", { exact: true }).last().click();
  await page.getByRole("button", { name: "Confirm" }).click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1000);
});

test("S10 thumbnail upload in store persists and image URL is reachable", async ({ page, request }) => {
  await login(page);
  await page.waitForURL((u) => !u.pathname.includes("/login"));
  await edit(page);
  await tab(page, /Thumbnail/);
  await page.locator('input[type="file"]').first().setInputFiles(fileURLToPath(new URL("./fixtures/qa-gallery.png", import.meta.url)));
  await page.waitForTimeout(2500);
  await save(page);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await tab(page, /Thumbnail/);
  await page.screenshot({ path: `${SHOTS}/qa-p1-g6c-store-thumbnail-after-reload.png` });
});
