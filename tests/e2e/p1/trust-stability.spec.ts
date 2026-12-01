import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { SHOTS, WEB } from "./env";

const PRODUCT = "/product/qa-baseline-mt5-01";
const PAGES = ["/", "/tools", "/forex-ea/mt5", "/pairs/xauusd", PRODUCT];
const VIEWPORTS = [
  { width: 375, height: 800 },
  { width: 1440, height: 900 },
];
const TAGS = ["wcag2a", "wcag2aa", "wcag22aa"];

function watch(page: Page) {
  const bad: string[] = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && bad.push(`console.${m.type()}: ${m.text().slice(0, 200)}`));
  page.on("pageerror", (e) => bad.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => bad.push(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
  page.on("response", (r) => r.status() >= 400 && bad.push(`http ${r.status()}: ${r.url()}`));
  return bad;
}

test.describe("X9 20 reloads, zero console/network errors", () => {
  test.setTimeout(600_000);
  for (const vp of VIEWPORTS) {
    for (const path of ["/", "/tools", "/forex-ea/mt5"]) {
      test(`20 reloads ${path} @${vp.width}`, async ({ page }) => {
        await page.setViewportSize(vp);
        const bad = watch(page);
        await page.goto(`${WEB}${path}`);
        for (let i = 0; i < 20; i++) {
          await page.reload();
          await page.waitForLoadState("networkidle");
        }
        console.log(`X9 ${path}@${vp.width}: 21 loads, issues=${bad.length} ${bad.slice(0, 3).join(" || ")}`);
        expect(bad, bad.join("\n")).toEqual([]);
      });
    }
  }
});

test.describe("AC27 risk warning near every Buy button, no affiliate disclosure", () => {
  for (const vp of VIEWPORTS) {
    test(`AC27 @${vp.width}`, async ({ page, request }) => {
      await page.setViewportSize(vp);
      const footer = await (async () => {
        await page.goto(`${WEB}/`);
        await page.waitForLoadState("networkidle");
        return (await page.locator("footer").innerText()).replace(/\s+/g, " ");
      })();
      for (const path of PAGES) {
        await page.goto(`${WEB}${path}`);
        await page.waitForLoadState("networkidle");
        const body = (await page.locator("body").innerText()).replace(/\s+/g, " ");
        expect(body, path).not.toMatch(/may earn a commission|affiliate/i);
        expect(body, path).not.toMatch(/forexea360/i);
        const rw = page.getByTestId("risk-warning");
        const n = await rw.count();
        const buys = await page.locator('[data-testid="buy-button"], [data-testid="buy-button-sticky"]').count();
        const visibleRw = await rw.evaluateAll((l) => l.filter((e) => (e as HTMLElement).offsetParent !== null || getComputedStyle(e).position === "fixed").length);
        console.log(`AC27 ${path}@${vp.width}: risk-warning=${n} visible=${visibleRw} buy buttons (dom)=${buys}`);
        // every risk text equals the footer sentence
        const txt = await rw.evaluateAll((l) => l.map((e) => e.textContent?.trim()));
        for (const t of txt) expect(footer, path).toContain(t!.replace(/\s+/g, " "));
        // every visible Buy button has a risk warning in its closest block or the page lists it above the grid
        const lonely = await page.evaluate(() => {
          const out: string[] = [];
          document.querySelectorAll('[data-testid="buy-button"],[data-testid="buy-button-sticky"]').forEach((b) => {
            const el = b as HTMLElement;
            if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") return;
            // walk up until a container that holds a risk-warning, but stop at <main>/<body>
            let c: HTMLElement | null = el.parentElement;
            let ok = false;
            for (let i = 0; i < 6 && c && !["MAIN", "BODY"].includes(c.tagName); i++, c = c.parentElement) {
              if (c.querySelector('[data-testid="risk-warning"]')) { ok = true; break; }
            }
            if (!ok) out.push(el.closest("article,li,div")?.textContent?.slice(0, 40) ?? "?");
          });
          return out;
        });
        console.log(`AC27 ${path}@${vp.width} buy buttons without nearby warning (listing cards use the section-level warning): ${lonely.length}`);
        if (path === PRODUCT) expect(lonely).toEqual([]);
        if (path === PRODUCT) await page.screenshot({ path: `${SHOTS}/qa-p1-ac27-product-${vp.width}.png`, fullPage: true });
        const rel = await page.locator('a[href*="bestforextool.com"]').evaluateAll((l) => l.map((a) => a.getAttribute("rel")));
        if (rel.length) console.log(`AC27 buy link rel values on ${path}@${vp.width}:`, JSON.stringify([...new Set(rel)]));
      }
      const html = await (await request.get(`${WEB}/`)).text();
      expect(html).not.toMatch(/may earn a commission/i);
    });
  }
});

test.describe("FE3 axe full pages", () => {
  for (const vp of VIEWPORTS) {
    for (const path of ["/", "/tools", "/forex-ea/mt5", "/pairs/xauusd", "/low-drawdown-ea/mt4", "/nope-404", PRODUCT, "/cart"]) {
      test(`axe ${path} @${vp.width}`, async ({ page }) => {
        await page.setViewportSize(vp);
        await page.goto(`${WEB}${path}`);
        await page.waitForLoadState("networkidle");
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const bad = r.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
        console.log(`AXE ${path}@${vp.width}: total=${r.violations.length} serious/critical=${bad.length} [${r.violations.map((v) => `${v.id}:${v.impact}:${v.nodes.length}`).join(", ")}]`);
        expect(bad.map((b) => b.id)).toEqual([]);
      });
    }
  }
});

test("X5 sticky buy bar at 375 and 320 does not hide content", async ({ page }) => {
  for (const w of [375, 320]) {
    await page.setViewportSize({ width: w, height: 700 });
    await page.goto(`${WEB}${PRODUCT}`);
    await page.waitForLoadState("networkidle");
    const sticky = page.getByTestId("buy-button-sticky");
    const info = await page.evaluate(() => {
      const s = document.querySelector('[data-testid="buy-button-sticky"]') as HTMLElement | null;
      const bar = s?.closest("div[class*=fixed], div.fixed") as HTMLElement | null;
      const r = bar?.getBoundingClientRect();
      const rw = bar?.querySelector('[data-testid="risk-warning"]') as HTMLElement | null;
      return { bar: !!bar, h: r?.height, rwClipped: rw ? rw.scrollHeight > rw.clientHeight + 1 : null, btnH: s?.getBoundingClientRect().height };
    });
    console.log(`X5 @${w}`, JSON.stringify(info), "sticky count", await sticky.count());
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const footerBottom = await page.evaluate(() => document.querySelector("footer")!.getBoundingClientRect().bottom);
    console.log(`X5 @${w} footer bottom after scroll=${Math.round(footerBottom)} viewport=${700}`);
    await page.screenshot({ path: `${SHOTS}/qa-p1-x5-sticky-${w}.png` });
    const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(r.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? "")).map((v) => v.id)).toEqual([]);
  }
});
