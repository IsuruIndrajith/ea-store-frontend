import { describe, expect, it } from "vitest";
import { shouldRetry } from "@/router";
import { ApiError } from "@/lib/api";

describe("shouldRetry", () => {
  it("never retries during SSR", () => {
    expect(shouldRetry(0, new ApiError("x", 503), true)).toBe(false);
    expect(shouldRetry(0, new TypeError("fetch failed"), true)).toBe(false);
  });
  it("browser retries 5xx/network up to 3x, not 4xx", () => {
    expect(shouldRetry(0, new ApiError("x", 503), false)).toBe(true);
    expect(shouldRetry(3, new ApiError("x", 503), false)).toBe(false);
    expect(shouldRetry(0, new ApiError("x", 404), false)).toBe(false);
  });
});
