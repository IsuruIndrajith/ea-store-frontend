import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EaSku } from "@/components/EaSku";
import { ldScript, productLd } from "@/lib/seo";

describe("EaSku line", () => {
  it("shows the EA ID", () => {
    const html = renderToStaticMarkup(<EaSku sku="T10EA-0008" />);
    expect(html).toContain('data-testid="ea-sku"');
    expect(html).toContain("EA ID: T10EA-0008");
  });
  it.each([null, undefined, ""])("renders nothing for %s", (sku) => {
    expect(renderToStaticMarkup(<EaSku sku={sku} />)).toBe("");
  });
});

describe("productLd offers.sku", () => {
  const p = { name: "A", buy_url: "https://b/", sale_price: 49 };
  it("is set inside offers, never top level", () => {
    const ld = productLd({ ...p, sku: "T10EA-0008" });
    expect(ld.offers).toMatchObject({ sku: "T10EA-0008" });
    expect(ld["@type"]).toBe("SoftwareApplication");
    expect("sku" in ld).toBe(false);
  });
  it("is absent for null sku or no offer", () => {
    expect(productLd({ ...p, sku: null }).offers).not.toHaveProperty("sku");
    expect(
      JSON.stringify(productLd({ name: "A", buy_url: null, sale_price: 49, sku: "T10EA-0008" })),
    ).not.toContain("sku");
  });
  it("escapes < in the script output", () => {
    const out = ldScript(productLd({ ...p, sku: "T10EA-</script><b>" })).children;
    expect(out).not.toContain("<");
    expect(out).toContain("u003c/script"); // the escaped form of "</script"
  });
});
