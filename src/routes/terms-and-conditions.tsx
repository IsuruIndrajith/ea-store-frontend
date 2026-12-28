import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";
import { RISK_WARNING_TEXT } from "@/components/RiskWarning";
import { BRAND } from "@/config/brand";
import { pageHead } from "@/lib/seo";

const C = BRAND.contact;
const INTRO = `The rules for using ${BRAND.siteName} and buying Expert Advisors, indicators and other trading tools from us.`;

export const Route = createFileRoute("/terms-and-conditions")({
  head: () =>
    pageHead({ title: "Terms and Conditions", description: INTRO, path: "/terms-and-conditions" }),
  component: () => (
    <InfoPage path="/terms-and-conditions" heading="Terms and Conditions" intro={INTRO}>
      <h2>1. About these terms</h2>
      <p>
        These terms apply to your use of {BRAND.siteName}, operated by {C.company}. By using the
        site or placing an order you accept them. If you do not agree, please do not use the site.
      </p>

      <h2>2. Eligibility and accounts</h2>
      <p>
        You must be at least 18 years old. You are responsible for keeping your login details safe
        and for all activity on your account. Tell us at once if you suspect unauthorised use.
      </p>

      <h2>3. Products and licences</h2>
      <ul>
        <li>
          Our products are digital: Expert Advisors, indicators, set files and source code for
          MetaTrader 4 and 5.
        </li>
        <li>
          On purchase you receive a personal, non-exclusive, non-transferable licence to use the
          product on the number of accounts stated on the product page.
        </li>
        <li>
          You may not resell, share, publish, decompile or remove licence protection from a product,
          except source-code products where the product page says otherwise.
        </li>
        <li>
          Product descriptions, screenshots and results are provided in good faith. Software
          versions may change over time.
        </li>
      </ul>

      <h2>4. Prices and payment</h2>
      <p>
        Prices are shown in US dollars unless stated otherwise and may include or exclude taxes
        depending on your location. Payment is taken at checkout through our secure payment
        provider. We may change prices at any time; the price confirmed at checkout is the price you
        pay.
      </p>

      <h2>5. Delivery</h2>
      <p>
        Download links and licence details are delivered to your account and by email, normally
        within minutes of payment. If you have not received them within 24 hours, please{" "}
        <Link to="/contact-us">contact us</Link>.
      </p>

      <h2>6. Refunds</h2>
      <p>
        Refunds are handled under our{" "}
        <Link to="/refund-and-returns-policy">Refund and Returns Policy</Link>, which forms part of
        these terms.
      </p>

      <h2>7. Trading risk and no financial advice</h2>
      <p>{RISK_WARNING_TEXT}</p>
      <p>
        Nothing on this site is investment advice. Reviews, rankings, backtests and live results are
        for information only and do not guarantee future performance. You decide whether and how to
        trade, and you are solely responsible for your trading results. Always test a product on a
        demo account first and never risk money you cannot afford to lose.
      </p>

      <h2>8. Acceptable use</h2>
      <p>
        You agree not to misuse the site, including attempting unauthorised access, scraping content
        at scale, uploading malware or using the site for unlawful purposes.
      </p>

      <h2>9. Intellectual property</h2>
      <p>
        The site content, including text, reviews, graphics and the {BRAND.name} name and logo,
        belongs to us or our licensors. Third-party product names and trademarks belong to their
        owners.
      </p>

      <h2>10. Limitation of liability</h2>
      <p>
        To the extent the law allows, we are not liable for trading losses, lost profits, or
        indirect or consequential damages arising from the use of the site or the products. Our
        total liability for any order is limited to the amount you paid for it. Nothing in these
        terms limits rights you have under consumer law that cannot be excluded.
      </p>

      <h2>11. Third-party links and services</h2>
      <p>
        The site links to brokers, signal providers and other third-party sites. We do not control
        them and are not responsible for their content or services.
      </p>

      <h2>12. Changes and governing law</h2>
      <p>
        We may update these terms; the date at the top shows the current version. Nothing in these
        terms affects mandatory consumer protections in your country of residence.
      </p>

      <h2>13. Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${C.email}`}>{C.email}</a> or our{" "}
        <Link to="/contact-us">contact page</Link>.
      </p>
    </InfoPage>
  ),
});
