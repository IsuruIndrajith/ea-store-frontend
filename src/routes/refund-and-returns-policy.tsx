import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";
import { BRAND } from "@/config/brand";
import { pageHead } from "@/lib/seo";

const C = BRAND.contact;
const INTRO =
  "When you can get your money back for a digital trading product, and how to ask for it.";

export const Route = createFileRoute("/refund-and-returns-policy")({
  head: () =>
    pageHead({
      title: "Refund and Returns Policy",
      description: INTRO,
      path: "/refund-and-returns-policy",
    }),
  component: () => (
    <InfoPage
      path="/refund-and-returns-policy"
      heading="Refund and Returns Policy"
      intro={INTRO}
      short={[
        ["14 days", "to ask for a refund"],
        ["72 hours", "for us to deliver a missing file"],
        ["5 to 10 days", "business days, for the money to go back"],
      ]}
    >
      <h2>1. Digital products</h2>
      <p>
        Everything sold on {BRAND.siteName} is a digital product (software, set files, source code
        or licences). Because digital files cannot be physically returned, a "return" means we
        cancel your licence and remove your download access when a refund is issued.
      </p>

      <h2>2. When you can get a refund</h2>
      <p>
        You can request a full refund within <strong>14 days</strong> of purchase if:
      </p>
      <ul>
        <li>
          The product does not work on the platform stated on the product page (MT4 or MT5) and our
          support team cannot fix it.
        </li>
        <li>The product is materially different from its description.</li>
        <li>You were charged twice for the same order, or charged in error.</li>
        <li>
          You did not receive the download or licence and we cannot deliver it within 72 hours.
        </li>
      </ul>

      <h2>3. When refunds are not available</h2>
      <ul>
        <li>
          Trading losses or results that did not meet your expectations. Past performance never
          guarantees future results.
        </li>
        <li>
          Change of mind after the product has been downloaded or the licence activated, except
          where the law gives you that right.
        </li>
        <li>
          Problems caused by your broker, VPS, internet connection or settings that differ from our
          recommendations.
        </li>
        <li>Source-code products, once the source files have been delivered.</li>
        <li>Requests made more than 14 days after purchase.</li>
      </ul>

      <h2>4. How to request a refund</h2>
      <ul>
        <li>
          Email <a href={`mailto:${C.email}`}>{C.email}</a> or use our{" "}
          <Link to="/contact-us">contact page</Link>.
        </li>
        <li>
          Include your order number, the email used at checkout and a short description of the
          problem, with screenshots if possible.
        </li>
        <li>We confirm receipt {C.responseTime} and may first offer troubleshooting help.</li>
      </ul>

      <h2>5. How refunds are paid</h2>
      <p>
        Approved refunds go back to the original payment method within 5 to 10 business days. Your
        bank or payment provider may take a few extra days to show the money. Once refunded, the
        licence is deactivated and you must delete all copies of the product.
      </p>

      <h2>6. Subscriptions and memberships</h2>
      <p>
        You can cancel a subscription at any time from your account; access continues until the end
        of the paid period. Renewal payments can be refunded if you ask within 7 days of the renewal
        and have not used the product since.
      </p>

      <h2>7. Your legal rights</h2>
      <p>
        This policy does not affect your statutory rights as a consumer. If you are in the UK or EU,
        the statutory 14-day cancellation right for digital content ends once you agree to immediate
        delivery and the download begins; the refund cases in section 2 still apply.
      </p>

      <h2>8. Questions</h2>
      <p>
        Contact {C.company} at <a href={`mailto:${C.email}`}>{C.email}</a> or on Telegram at{" "}
        <a href={C.telegramUrl} target="_blank" rel="noopener noreferrer">
          {C.telegram}
        </a>
        . Support is available 24/7. See also our{" "}
        <Link to="/terms-and-conditions">Terms and Conditions</Link>.
      </p>
    </InfoPage>
  ),
});
