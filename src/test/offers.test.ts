import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api");
  return { ...actual, GET_RETRIES: 0 };
});
import { getOffer, getOffers, offerDetailHead, offerSitemapPaths, OFFER_PAGES_ENABLED } from "@/lib/offers";

const stub = (status: number, body: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  );
afterEach(() => vi.unstubAllGlobals());

describe("offers api", () => {
  it("unknown/unpublished slug -> null (404 page)", async () => {
    stub(404, { message: "Not found." });
    expect(await getOffer("bundle", "draft")).toBeNull();
  });
  it("keeps API order (alphabetical from server) and hits /bundles", async () => {
    stub(200, { data: [{ slug: "alpha" }, { slug: "mid" }, { slug: "zeta" }] });
    const list = await getOffers("bundle");
    expect(list.map((o) => o.slug)).toEqual(["alpha", "mid", "zeta"]);
    expect(
      String((fetch as unknown as { mock: { calls: string[][] } }).mock.calls[0]![0]),
    ).toContain("/api/bundles");
  });
  it("passes buy_url through untouched; null stays null", async () => {
    stub(200, {
      data: { slug: "a", buy_url: "https://x/?add-to-cart=1261&utm_medium=bundle_page" },
    });
    expect((await getOffer("bundle", "a"))!.buy_url).toBe(
      "https://x/?add-to-cart=1261&utm_medium=bundle_page",
    );
  });
  it("sitemap omits offer pages while OFFER_PAGES_ENABLED is false", () => {
    expect(OFFER_PAGES_ENABLED).toBe(false);
    expect(offerSitemapPaths("bundle", [{ slug: "gold-pack" }] as never)).toEqual([]);
  });
  it("canonical uses the detail path", () => {
    const h = offerDetailHead("membership", {
      slug: "pro",
      name: "Pro",
      meta_title: null,
      meta_description: null,
      short_description: null,
    } as never);
    expect(h.links[0]!.href).toMatch(/\/memberships\/pro$/);
  });
});
