import { describe, expect, it } from "vitest";
import { categoryHeading, fallbackIntro } from "@/lib/seo";

describe("categoryHeading (spec P1.3)", () => {
  const parent = { name: "Forex EA" };
  it("uses 'parent - name' when heading is null and a parent exists", () => {
    expect(categoryHeading({ heading: null, name: "Meta Trader 4" }, parent)).toBe(
      "Forex EA - Meta Trader 4",
    );
    expect(
      categoryHeading({ heading: null, name: "Meta Trader 4" }, { name: "Low Drawdown EA" }),
    ).not.toBe(categoryHeading({ heading: null, name: "Meta Trader 4" }, parent));
    expect(fallbackIntro(categoryHeading({ name: "X" }, parent))).toContain("Forex EA - X");
  });
  it("uses name without a parent", () => {
    expect(categoryHeading({ heading: null, name: "MyFxBook EA" })).toBe("MyFxBook EA");
  });
  it("explicit heading wins", () => {
    expect(categoryHeading({ heading: "Custom", name: "N" }, parent)).toBe("Custom");
  });
});
