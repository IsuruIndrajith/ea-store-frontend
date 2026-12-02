import { renderToStaticMarkup } from "react-dom/server";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
    ...r
  }: {
    to: string;
    params?: { slug: string };
    children: unknown;
  }) => (
    <a href={params ? to.replace("$slug", params.slug) : to} {...r}>
      {children as never}
    </a>
  ),
}));

import { OfferCard, type OfferListItem } from "@/components/OfferCard";
import { OfferDetailLayout, type OfferDetail } from "@/components/OfferLayouts";
import { PlanSelector } from "@/components/PlanSelector";
import { OfferDetailSkeleton } from "@/components/OfferDetailSkeleton";

const card: OfferListItem = {
  slug: "b",
  type: "bundle",
  name: "B",
  short_description: null,
  image_url: null,
  price: null,
  buy_url: null,
  item_count: 3,
};
const detail: OfferDetail = {
  ...card,
  type: "membership",
  long_description: null,
  meta_title: null,
  meta_description: null,
  items: [
    {
      position: 1,
      product: {
        slug: "a",
        name: "Alpha",
        platform: "MT5",
        thumbnail_url: null,
        rating: null,
        short_description: "Fast",
        verdict: "Solid",
        price: 99,
      },
    },
    {
      position: 2,
      product: { slug: "c", name: "Gamma", platform: null, thumbnail_url: null, rating: null },
    },
  ],
  plans: [
    {
      label: "1 month",
      price: 19,
      buy_url: "https://bestforextool.com/?add-to-cart=1&variation_id=2001",
    },
    {
      label: "1 year",
      price: null,
      buy_url: "https://bestforextool.com/?add-to-cart=1&variation_id=2002",
    },
    { label: "2 years", price: null, buy_url: null },
  ],
  buy_url: "https://bestforextool.com/?add-to-cart=1&variation_id=2001",
};

describe("P2-FU-03", () => {
  it("card count line", () => {
    expect(renderToStaticMarkup(<OfferCard offer={card} />)).toContain("Includes 3 EAs");
    expect(renderToStaticMarkup(<OfferCard offer={{ ...card, item_count: 1 }} />)).toContain(
      "Includes 1 EA<",
    );
    expect(renderToStaticMarkup(<OfferCard offer={{ ...card, item_count: 0 }} />)).not.toContain(
      "Includes",
    );
  });
  it("included section and empty state", () => {
    const html = renderToStaticMarkup(<OfferDetailLayout offer={detail} breadcrumbs={[]} />);
    expect(html).toContain("Included EAs");
    expect(html).toContain("Includes 2 EAs");
    expect(html).toContain('href="/product/a"');
    expect(html).toContain("Verdict:");
    expect(html).toContain("$99.00");
    expect(html).toContain("included-ea-placeholder");
    const empty = renderToStaticMarkup(
      <OfferDetailLayout offer={{ ...detail, items: [] }} breadcrumbs={[]} />,
    );
    expect(empty).toContain('data-testid="included-empty"');
    expect(empty).toContain("No EAs from this membership are listed on the site right now.");
  });
  it("buy block: null buy_url has no bestforextool link, risk warning kept", () => {
    const html = renderToStaticMarkup(
      <OfferDetailLayout offer={{ ...detail, plans: [], buy_url: null }} breadcrumbs={[]} />,
    );
    expect(html).not.toContain("bestforextool");
    expect(html).toContain("Not available yet");
    const block = html.slice(html.indexOf("offer-buy-block"));
    expect(block).toContain("risk-warning");
    expect(html).not.toContain("plan-selector");
  });
  it("plan selector SSR: first checked, default buy href, noscript per plan with warning", () => {
    const html = renderToStaticMarkup(<OfferDetailLayout offer={detail} breadcrumbs={[]} />);
    expect(html).toMatch(/<input[^>]*type="radio"[^>]*checked=""/);
    expect(html.match(/checked=""/g)).toHaveLength(1);
    expect(html).toContain("Choose a plan");
    expect(html).toContain('href="https://bestforextool.com/?add-to-cart=1&amp;variation_id=2001"');
    expect(html).toContain("Not available yet");
    expect(html).toContain("disabled");
    const ns = html.slice(html.indexOf("<noscript>"), html.indexOf("</noscript>"));
    expect(ns.match(/Buy 1 month|Buy 1 year/g)).toHaveLength(2);
    expect(ns).not.toContain("2 years");
    expect(ns.match(/risk-warning/g)).toHaveLength(2);
    expect(html).toContain("$19.00");
  });
  it("selector renders nothing without plans; no forbidden copy", () => {
    expect(renderToStaticMarkup(<PlanSelector plans={[]} selected={0} onChange={() => {}} />)).toBe(
      "",
    );
    const html = renderToStaticMarkup(<OfferDetailLayout offer={detail} breadcrumbs={[]} />);
    expect(html).not.toMatch(/commission|guarantee(?!d? future)|save |line-through|<del|<s>/i);
  });
  it("plan switch updates buy href and price", () => {
    render(<OfferDetailLayout offer={detail} breadcrumbs={[]} />);
    const buy = () => document.querySelector('[data-testid="offer-buy-block"] a[href*="bestforextool"]');
    expect(buy()?.getAttribute("href")).toContain("2001");
    fireEvent.click(screen.getByLabelText(/1 year/));
    expect(buy()?.getAttribute("href")).toContain("2002");
    expect(screen.queryByTestId("offer-price")).toBeNull();
  });
  it("skeleton", () => {
    expect(renderToStaticMarkup(<OfferDetailSkeleton />)).toContain("offer-detail-skeleton");
  });
});
