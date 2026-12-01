import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { SHOTS, WEB } from "./env";

const TOP = ["All Tools", "Currency Pairs", "Forex EA", "Forex Indicator", "Low Drawdown EA", "Myfxbook EA", "Live Signal EA", "Source Code"];
const CHILDREN: Record<string, string[]> = {
  "Currency Pairs": ["XAUUSD", "BTCUSD", "EURUSD", "GBPUSD", "AUDCAD", "XAGUSD"],
  "Forex EA": ["Meta Trader 4", "Meta Trader 5"],
  "Forex Indicator": ["MT4 Indicator", "MT5 Indicator"],
  "Low Drawdown EA": ["Meta Trader 4", "Meta Trader 5"],
};
const nav = (p: Page) => p.locator('[data-testid="nav-desktop"]');
const wait = async (p: Page) => {
  await p.waitForLoadState("networkidle");
};
const active = (p: Page) => p.evaluate(() => document.activeElement?.textContent?.trim());
const serious = (r: { violations: { impact?: string | null }[] }) => r.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
const TAGS = ["wcag2a", "wcag2aa", "wcag22aa"];

test.describe("desktop header 1440", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("AC7 order, labels, hrefs, hidden items, no ? and no /shop", async ({ page }) => {
    await page.goto(`${WEB}/`);
    await wait(page);
    const tops = await nav(page)
      .locator(":scope > ul > li")
      .evaluateAll((l) => l.map((x) => x.querySelector("button,a")?.textContent?.trim()));
    expect(tops).toEqual(TOP);
    for (const [label, kids] of Object.entries(CHILDREN)) {
      const li = nav(page).locator(":scope > ul > li", { hasText: label }).first();
      const txt = await li.locator("ul a").allTextContents();
      expect(txt.map((t) => t.trim())).toEqual(kids);
    }
    const hrefs = await nav(page).locator("a").evaluateAll((l) => l.map((a) => a.getAttribute("href")));
    expect(hrefs.length).toBe(16);
    expect(hrefs.some((h) => h!.includes("?"))).toBe(false);
    expect(hrefs).not.toContain("/shop");
    expect(hrefs).toContain("/tools");
    expect(await nav(page).getByText(/Membership|EA Bundle|Blog|Contact Us|About Us/).count()).toBe(0);
    expect(await page.locator('[data-testid="site-header"] a[href="/"]').count()).toBeGreaterThan(0);
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac7-header-1440.png`, clip: { x: 0, y: 0, width: 1440, height: 200 } });
  });

  test("AC5 keyboard: tab order, Enter/Space open, Esc closes and returns focus, Enter navigates", async ({ page }) => {
    await page.goto(`${WEB}/`);
    await wait(page);
    const seen: string[] = [];
    await page.locator("body").press("Tab");
    for (let i = 0; i < 40 && seen.length < TOP.length; i++) {
      const info = await page.evaluate(() => {
        const a = document.activeElement as HTMLElement;
        return { inNav: !!a.closest('[data-testid="nav-desktop"]'), text: a.textContent?.trim() ?? "" };
      });
      if (info.inNav) seen.push(info.text);
      await page.keyboard.press("Tab");
    }
    expect(seen).toEqual(TOP);
    const ring = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="nav-desktop"] button') as HTMLElement;
      el.focus();
      const cs = getComputedStyle(el);
      return { outline: cs.outlineStyle + " " + cs.outlineWidth, shadow: cs.boxShadow };
    });
    console.log("FOCUS RING", JSON.stringify(ring));
    expect(ring.outline.startsWith("none") && ring.shadow === "none").toBe(false);
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac5-focus-ring-1440.png`, clip: { x: 0, y: 0, width: 1440, height: 200 } });
    const trig = nav(page).getByRole("button", { name: "Forex EA" });
    await trig.focus();
    await page.keyboard.press("Enter");
    await expect(trig).toHaveAttribute("aria-expanded", "true");
    await expect(nav(page).getByRole("link", { name: "Meta Trader 5" }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trig).toHaveAttribute("aria-expanded", "false");
    expect(await active(page)).toBe("Forex EA");
    await page.keyboard.press("Space");
    await expect(trig).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    expect(await active(page)).toBe("Meta Trader 4");
    await page.keyboard.press("Shift+Tab");
    expect(await active(page)).toBe("Forex EA");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    expect(await active(page)).toBe("Meta Trader 5");
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac5-open-menu-1440.png`, clip: { x: 0, y: 0, width: 1440, height: 300 } });
    await page.keyboard.press("Enter");
    await page.waitForURL("**/forex-ea/mt5");
    await wait(page);
    const t2 = nav(page).getByRole("button", { name: "Forex EA" });
    // observation (minor): after keyboard navigation the dropdown stays open while focus remains on the link
    console.log("OBS menu expanded after keyboard navigation:", await t2.getAttribute("aria-expanded"));
    await page.keyboard.press("Escape");
    await t2.focus();
    await page.keyboard.press("Enter");
    await expect(t2).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(t2).toHaveAttribute("aria-expanded", "false");
  });

  test("hover opens a dropdown with a real pointer", async ({ page }) => {
    await page.goto(`${WEB}/`);
    await wait(page);
    const trig = nav(page).getByRole("button", { name: "Currency Pairs" });
    await trig.hover();
    await expect(trig).toHaveAttribute("aria-expanded", "true");
    await page.mouse.move(5, 500);
    await expect(trig).toHaveAttribute("aria-expanded", "false");
  });

  test("AC8 active state per page", async ({ page }) => {
    const cases: [string, string | null, string | null][] = [
      ["/forex-ea/mt5", "Meta Trader 5", "Forex EA"],
      ["/tools", "All Tools", null],
      ["/pairs/xauusd", "XAUUSD", "Currency Pairs"],
      ["/myfxbook-ea", "Myfxbook EA", null],
      ["/product/qa-baseline-mt5-01", null, null],
    ];
    for (const [path, cur, group] of cases) {
      await page.goto(`${WEB}${path}`);
      await wait(page);
      const current = await page.locator('[data-testid="nav-desktop"] [aria-current="page"]').allTextContents();
      expect(current.map((t) => t.trim()), path).toEqual(cur ? [cur] : []);
      if (group) {
        const cls = await nav(page).getByRole("button", { name: group }).getAttribute("class");
        expect(cls, path).toContain("text-primary");
        const sib = await nav(page)
          .getByRole("button", { name: group === "Forex EA" ? "Forex Indicator" : "Forex EA" })
          .getAttribute("class");
        expect(sib).not.toContain("text-primary");
      }
    }
  });

  for (const [name, path] of [["home", "/"], ["listing", "/forex-ea/mt5"]] as const) {
    test(`AC9 axe + target size, header closed and open, ${name}`, async ({ page }) => {
      await page.goto(`${WEB}${path}`);
      await wait(page);
      const run = async (label: string) => {
        const r = await new AxeBuilder({ page }).include('[data-testid="site-header"]').withTags(TAGS).analyze();
        console.log(`AXE ${name} ${label}: violations=${r.violations.length} serious/critical=${serious(r).length} ${r.violations.map((b) => b.id + ":" + b.impact).join(",")}`);
        expect(serious(r)).toEqual([]);
      };
      await run("closed");
      await nav(page).getByRole("button", { name: "Currency Pairs" }).focus();
      await page.keyboard.press("Enter");
      await run("open");
      const small = await page
        .locator('[data-testid="site-header"] a:visible, [data-testid="site-header"] button:visible')
        .evaluateAll((l) =>
          l
            .map((e) => {
              const r = e.getBoundingClientRect();
              return { t: e.textContent?.trim() || e.getAttribute("aria-label"), w: r.width, h: r.height };
            })
            .filter((x) => x.w < 24 || x.h < 24),
        );
      console.log("SMALL TARGETS", JSON.stringify(small));
      expect(small).toEqual([]);
    });
  }

  test("X6 header height, no overflow, sticky header does not hide focused element", async ({ page }) => {
    for (const w of [1024, 1100, 1280, 1440]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto(`${WEB}/tools`);
      await wait(page);
      const h = await page.locator('[data-testid="site-header"]').evaluate((e) => Math.round(e.getBoundingClientRect().height));
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      console.log(`X6 width=${w} headerHeight=${h} overflow=${ov}`);
      expect(ov).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${WEB}/forex-ea/mt5`);
    await wait(page);
    await page.mouse.wheel(0, 1400);
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      if (await page.evaluate(() => !document.activeElement?.closest('[data-testid="site-header"]'))) break;
    }
    const r = await page.evaluate(() => {
      const a = document.activeElement as HTMLElement;
      const hdr = document.querySelector('[data-testid="site-header"]')!;
      return { top: a.getBoundingClientRect().top, headerBottom: hdr.getBoundingClientRect().bottom, pos: getComputedStyle(hdr).position };
    });
    console.log("X6 focus", JSON.stringify(r));
    expect(r.top).toBeGreaterThanOrEqual(r.headerBottom - 1);
  });
});

test.describe("mobile header 375", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("AC6 hamburger, expand Currency Pairs, tap XAUUSD, focus trap, Esc returns focus", async ({ page }) => {
    await page.goto(`${WEB}/`);
    await wait(page);
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac6-mobile-closed-375.png` });
    const ham = page.getByTestId("nav-hamburger");
    await ham.click();
    const panel = page.getByTestId("nav-mobile-panel");
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    expect(await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))).toBe("nav-hamburger");
    await ham.click();
    const outside: string[] = [];
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() => !!document.activeElement?.closest('[data-testid="nav-mobile-panel"],[data-testid="nav-hamburger"]'));
      if (!inside) outside.push(await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 80) ?? ""));
    }
    console.log("FOCUS OUTSIDE PANEL", outside.length);
    expect(outside).toEqual([]);
    await panel.getByRole("button", { name: /Currency Pairs/ }).click();
    await page.screenshot({ path: `${SHOTS}/qa-p1-ac6-mobile-open-375.png` });
    await panel.getByRole("link", { name: "XAUUSD" }).click();
    await page.waitForURL("**/pairs/xauusd");
    await expect(page.getByTestId("nav-mobile-panel")).toHaveCount(0);
  });

  test("AC6 no horizontal overflow at 320..1440 on 4 pages, menu open", async ({ page }) => {
    for (const path of ["/", "/tools", "/forex-ea/mt5", "/product/qa-baseline-mt5-01"]) {
      for (const w of [320, 375, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width: w, height: 800 });
        await page.goto(`${WEB}${path}`);
        await wait(page);
        const d = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(d, `${path}@${w}`).toBeLessThanOrEqual(0);
        if (w < 1024) {
          await page.getByTestId("nav-hamburger").click();
          const d2 = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(d2, `${path}@${w} menu open`).toBeLessThanOrEqual(0);
        }
      }
    }
  });

  test("AC9 axe mobile header closed and open", async ({ page }) => {
    await page.goto(`${WEB}/`);
    await wait(page);
    let r = await new AxeBuilder({ page }).include('[data-testid="site-header"]').withTags(TAGS).analyze();
    console.log("AXE mobile closed", r.violations.map((v) => v.id + ":" + v.impact).join(",") || "none");
    expect(serious(r)).toEqual([]);
    await page.getByTestId("nav-hamburger").click();
    r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    console.log("AXE mobile open (full page)", r.violations.map((v) => v.id + ":" + v.impact).join(",") || "none");
    expect(serious(r)).toEqual([]);
    const small = await page
      .locator('[data-testid="nav-mobile-panel"] a:visible, [data-testid="nav-mobile-panel"] button:visible, [data-testid="nav-hamburger"]')
      .evaluateAll((l) =>
        l
          .map((e) => {
            const b = e.getBoundingClientRect();
            return { t: e.textContent?.trim(), h: b.height, w: b.width };
          })
          .filter((x) => x.w < 24 || x.h < 24),
      );
    expect(small).toEqual([]);
  });
});
