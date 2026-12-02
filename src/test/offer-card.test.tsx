import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, params, children, ...r }: { to: string; params?: { slug: string }; children: unknown }) => (
    <a href={params ? to.replace("$slug", params.slug) : to} {...r}>
      {children as never}
    </a>
  ),
}));

import { OfferCard, type OfferListItem } from "@/components/OfferCard";

const base: OfferListItem = {
  slug: "pro",
  type: "bundle",
  name: "Pro Bundle",
  short_description: "Three EAs",
  image_url: null,
  price: null,
  buy_url: "https://x",
  item_count: 3,
};

describe("OfferCard", () => {
  it("renders no price when null and never a Buy button", () => {
    const html = renderToStaticMarkup(<OfferCard offer={base} />);
    expect(html).not.toContain("$");
    expect(html).not.toContain("buy-button");
    expect(html).toContain('href="/ea-bundles/pro"');
  });
  it("renders $49.00 with no billing text", () => {
    const html = renderToStaticMarkup(
      <OfferCard offer={{ ...base, type: "membership", price: 49 }} />,
    );
    expect(html).toContain("$49.00");
    expect(html).not.toMatch(/month|year|save|commission/i);
    expect(html).toContain('href="/memberships/pro"');
  });
});
