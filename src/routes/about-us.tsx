import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";
import { RiskWarning } from "@/components/RiskWarning";
import { BRAND } from "@/config/brand";
import { breadcrumbLd, organizationLd, pageHead } from "@/lib/seo";

const INTRO = `${BRAND.siteName} ranks and reviews Expert Advisors (EAs) for MetaTrader 4 and MetaTrader 5, so traders can compare robots, settings and real results in one place.`;

export const Route = createFileRoute("/about-us")({
  head: () =>
    pageHead({
      title: "About Us",
      description: INTRO,
      path: "/about-us",
      ld: [
        organizationLd(),
        breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "About Us", path: "/about-us" },
        ]),
      ],
    }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <InfoPage heading={`About ${BRAND.name}`} intro={INTRO}>
      <h2>Who we are</h2>
      <p>
        {BRAND.name} is operated by {BRAND.contact.company}, a small team of traders, developers and
        analysts who have spent years testing automated trading systems. We started {BRAND.siteName}{" "}
        because finding reliable information about trading robots was hard: sales pages promise a
        lot, and independent data is scattered.
      </p>

      <h2>What we do</h2>
      <ul>
        <li>
          <strong>Review and rank EAs.</strong> Every product page shows the platform, supported
          pairs, key features and, where available, live signal and Myfxbook results.
        </li>
        <li>
          <strong>Publish setting reviews.</strong> Our{" "}
          <Link to="/setting-reviews">setting reviews</Link> explain how a set file behaves, which
          account size it suits and what risk it carries.
        </li>
        <li>
          <strong>Sell licences and downloads.</strong> You can buy the tools we list through our
          secure checkout, with support from our team after the purchase.
        </li>
      </ul>

      <h2>How we review</h2>
      <p>
        We look at verified track records first (live signals and third-party statistics), then
        backtests, drawdown, the trading logic and the quality of the vendor's documentation. We
        update reviews when new results or new versions appear. A high ranking means a product
        performed well in our checks; it is never a promise of future profit.
      </p>

      <h2>Our promises to you</h2>
      <ul>
        <li>No guaranteed-profit claims. Forex trading is risky and every review says so.</li>
        <li>No fake countdowns or invented scarcity.</li>
        <li>
          Clear prices, a clear <Link to="/refund-and-returns-policy">refund policy</Link> and real
          people behind the support inbox.
        </li>
        <li>
          Your data is handled as described in our <Link to="/privacy-policy">Privacy Policy</Link>.
        </li>
      </ul>

      <h2>Get in touch</h2>
      <p>
        Questions about a product, an order or a review? <Link to="/contact-us">Contact us</Link>.
        Our support team responds immediately and is available 24/7.
      </p>

      <RiskWarning className="mt-10 rounded-lg border border-border/60 p-4" />
    </InfoPage>
  );
}
