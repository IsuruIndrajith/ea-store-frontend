import { describe, expect, it } from "vitest";
import { withCap } from "@/lib/api";

describe("withCap", () => {
  it("returns the value when fast", async () => {
    expect(await withCap(Promise.resolve(5), 50)).toBe(5);
  });
  it("returns null when slow", async () => {
    expect(await withCap(new Promise((r) => setTimeout(() => r(1), 300)), 20)).toBeNull();
  });
  it("returns null on rejection", async () => {
    expect(await withCap(Promise.reject(new Error("x")), 50)).toBeNull();
  });
});
