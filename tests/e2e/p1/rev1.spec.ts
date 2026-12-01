import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { WEB } from "./env";

// REV-01 fix cycle 1. Needs the seeded throwaway store with ALL category heading/meta_title null (see QA_REPORT-P1.md).
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const CASES: [string, string][] = [
  ["/forex-ea/mt4", "Forex EA - Meta Trader 4"],
  ["/low-drawdown-ea/mt4", "Low Drawdown EA - Meta Trader 4"],
  ["/forex-ea/mt5", "Forex EA - Meta Trader 5"],
  ["/low-drawdown-ea/mt5", "Low Drawdown EA - Meta Trader 5"],
  ["/myfxbook-ea", "Myfxbook EA"], // top-level leaf keeps its name
];

test("REV-01 title, h1, description and fallback intro follow '{parent} - {name}'", async ({ request }) => {
  const titles = new Set<string>();
  for (const [path, heading] of CASES) {
    const html = await (await request.get(`${WEB}${path}`)).text();
    const title = html.match(/<title[^>]*>(.*?)<\/title>/s)![1];
    expect(title, path).toBe(`${heading} — Top10EA`);
    expect(html.match(/<h1[^>]*>(.*?)<\/h1>/s)![1].replace(/<[^>]+>/g, ""), path).toBe(heading);
    expect(html, path).toContain(`Browse the published ${heading} reviewed on Top10EA.`);
    titles.add(title);
  }
  expect(titles.size).toBe(CASES.length);
});

test("REV-09 every risk warning instance has data-testid, footer included", async ({ page }) => {
  for (const path of ["/", "/tools", "/forex-ea/mt4", "/nope", "/cart"]) {
    await page.goto(`${WEB}${path}`);
    const total = await page.getByText("Past performance does not guarantee future results.").count();
    expect(await page.getByTestId("risk-warning").count(), path).toBe(total);
    expect(await page.locator("footer").getByTestId("risk-warning").count(), path).toBe(1);
  }
});

for (const w of [375, 1440]) {
  for (const path of ["/forex-ea/mt4", "/tools"]) {
    test(`axe ${path} @${w}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto(`${WEB}${path}`);
      await page.waitForLoadState("networkidle");
      const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      console.log(`AXE ${path}@${w}: [${r.violations.map((v) => `${v.id}:${v.impact}:${v.nodes.length}`).join(", ") || "none"}]`);
      expect(r.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? "")).map((v) => v.id)).toEqual([]);
    });
  }
}
