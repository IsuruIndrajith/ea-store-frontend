import { test, expect } from "@playwright/test";
import { SHOTS, WEB } from "./env";

const PRODUCT = "/product/qa-baseline-mt5-01";

// BUG-8 / X5: sticky Buy bar must not cover the footer, still shows the risk warning, no blank space at 1440.
for (const [w, h] of [[320, 700], [375, 700], [1440, 900]] as const) {
  test(`BUG-8 sticky bar vs footer @${w}`, async ({ page }) => {
    const errs: string[] = [];
    page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    page.on("pageerror", (e) => errs.push(e.message));
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${WEB}${PRODUCT}`);
    await page.waitForLoadState("networkidle");
    const bar = page.getByTestId("buy-button-sticky").locator("xpath=ancestor::div[contains(@class,'sticky') or contains(@class,'fixed')][1]");
    // state at top of page
    const top = await page.evaluate(() => {
      const s = document.querySelector('[data-testid="buy-button-sticky"]') as HTMLElement;
      let bar: HTMLElement | null = s;
      while (bar && !/(^|\s)(sticky|fixed)(\s|$)/.test(bar.className)) bar = bar.parentElement;
      const r = bar!.getBoundingClientRect();
      return { display: getComputedStyle(bar!).display, position: getComputedStyle(bar!).position, bottom: Math.round(r.bottom), height: Math.round(r.height) };
    });
    console.log(`BUG8 @${w} top-of-page bar`, JSON.stringify(top), "vh", h);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    const end = await page.evaluate(() => {
      const f = document.querySelector("footer") as HTMLElement;
      const fr = f.getBoundingClientRect();
      const s = document.querySelector('[data-testid="buy-button-sticky"]') as HTMLElement;
      let bar: HTMLElement | null = s;
      while (bar && !/(^|\s)(sticky|fixed)(\s|$)/.test(bar.className)) bar = bar.parentElement;
      const br = bar!.getBoundingClientRect();
      const visible = getComputedStyle(bar!).display !== "none";
      const links = Array.from(f.querySelectorAll("a"));
      // every footer link: is the topmost element at its centre the link itself (not covered)?
      const covered = links.filter((a) => {
        const r = a.getBoundingClientRect();
        if (!r.width) return false;
        const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !(el && (a === el || a.contains(el)));
      }).map((a) => a.textContent?.trim());
      const rw = bar!.querySelector('[data-testid="risk-warning"]') as HTMLElement | null;
      return {
        footerTop: Math.round(fr.top), footerBottom: Math.round(fr.bottom), vh: innerHeight, scrollH: document.documentElement.scrollHeight, docW: document.documentElement.scrollWidth, vw: innerWidth,
        barVisible: visible, barTop: Math.round(br.top), barBottom: Math.round(br.bottom), overlapsFooter: visible && br.bottom > fr.top && br.top < fr.bottom,
        footerLinks: links.length, coveredLinks: covered, riskInBar: !!rw, riskText: rw?.textContent?.trim().slice(0, 60), riskClipped: rw ? rw.scrollHeight > rw.clientHeight + 1 : null,
        blankBelowFooter: document.documentElement.scrollHeight - Math.round(window.scrollY + fr.bottom),
      };
    });
    console.log(`BUG8 @${w} bottom state`, JSON.stringify(end));
    await page.screenshot({ path: `${SHOTS}/qa-p1r1-bug8-${w}.png` });
    expect(end.docW).toBe(end.vw);
    expect(end.coveredLinks).toEqual([]);
    expect(end.footerBottom).toBeLessThanOrEqual(end.vh + 1);
    if (w < 1024) {
      expect(end.barVisible).toBe(true);
      expect(end.overlapsFooter).toBe(false);
      expect(end.riskInBar).toBe(true);
      expect(end.riskClipped).toBe(false);
      expect(top.bottom).toBe(h); // stuck to viewport bottom while reading
    } else {
      expect(end.barVisible).toBe(false);
      expect(Math.abs(end.blankBelowFooter)).toBeLessThanOrEqual(2);
    }
    expect(errs).toEqual([]);
    void bar;
  });
}

// AC27 / BUG-7: the Related products grid has a risk warning right above it; element screenshot as evidence.
for (const [w, h] of [[375, 800], [1440, 900]] as const) {
  test(`AC27 related products risk warning @${w}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.goto(`${WEB}${PRODUCT}`);
    await page.waitForLoadState("networkidle");
    const sec = page.locator("section", { has: page.getByRole("heading", { name: /related products/i }) }).first();
    await sec.scrollIntoViewIfNeeded();
    const info = await sec.evaluate((s) => {
      const rw = s.querySelector('[data-testid="risk-warning"]') as HTMLElement | null;
      const btns = Array.from(s.querySelectorAll('[data-testid="buy-button"]')) as HTMLElement[];
      const grid = btns[0]?.closest("ul,div[class*=grid]") as HTMLElement | null;
      return { risk: !!rw, riskVisible: !!rw && rw.getBoundingClientRect().height > 0, riskTop: rw ? Math.round(rw.getBoundingClientRect().top) : null, firstBtnTop: btns[0] ? Math.round(btns[0].getBoundingClientRect().top) : null, buyButtons: btns.length, gridTag: grid?.tagName };
    });
    console.log(`AC27 related @${w}`, JSON.stringify(info));
    await sec.screenshot({ path: `${SHOTS}/qa-p1r1-ac27-related-${w}.png` });
    expect(info.risk).toBe(true);
    expect(info.riskVisible).toBe(true);
    expect(info.buyButtons).toBeGreaterThan(0);
    expect(info.riskTop!).toBeLessThan(info.firstBtnTop!);
  });
}
