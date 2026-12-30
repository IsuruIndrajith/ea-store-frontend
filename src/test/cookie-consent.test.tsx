import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: unknown }) => (
    <a href={to}>{children as never}</a>
  ),
}));

const w = window as unknown as Record<string, unknown>;
const tags = () => document.querySelectorAll('script[src*="googletagmanager"]').length;
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

async function show(id = "G-TEST", siteEnv = "production") {
  vi.stubEnv("VITE_GA_ID", id);
  vi.stubEnv("VITE_SITE_ENV", siteEnv);
  vi.resetModules();
  const { CookieConsent } = await import("@/components/CookieConsent");
  return render(<CookieConsent />);
}

beforeEach(() => {
  localStorage.clear();
  document.head.innerHTML = "";
  delete w["dataLayer"];
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("CookieConsent", () => {
  it("loads Analytics only after Accept, and remembers it", async () => {
    const first = await show();
    expect(screen.getByTestId("cookie-banner")).toBeInTheDocument();
    expect(tags()).toBe(0);
    click("Accept");
    expect(tags()).toBe(1);
    expect(screen.queryByTestId("cookie-banner")).toBeNull();

    first.unmount();
    document.head.innerHTML = "";
    delete w["dataLayer"];
    await show();
    expect(tags()).toBe(1);
    expect(screen.queryByTestId("cookie-banner")).toBeNull();
  });

  it("never loads after Decline, and does not ask again", async () => {
    const first = await show();
    click("Decline");
    first.unmount();
    await show();
    expect(tags()).toBe(0);
    expect(screen.queryByTestId("cookie-banner")).toBeNull();
  });

  it("stops and clears its cookies when consent is withdrawn", async () => {
    await show();
    click("Accept");
    document.cookie = "_ga=1; path=/";
    document.cookie = "cart=1; path=/";
    click("Cookie settings");
    click("Decline");
    expect(w["ga-disable-G-TEST"]).toBe(true);
    expect(document.cookie).toBe("cart=1");
  });

  it("shows nothing without an ID or outside production", async () => {
    expect((await show("")).container).toBeEmptyDOMElement();
    expect((await show("G-TEST", "")).container).toBeEmptyDOMElement();
  });
});
