import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";
import { BRAND } from "@/config/brand";
import { pageHead } from "@/lib/seo";

const C = BRAND.contact;
const INTRO = `How ${BRAND.siteName} collects, uses and protects your personal data, and the choices you have.`;

export const Route = createFileRoute("/privacy-policy")({
  head: () => pageHead({ title: "Privacy Policy", description: INTRO, path: "/privacy-policy" }),
  component: () => (
    <InfoPage path="/privacy-policy" heading="Privacy Policy" intro={INTRO}>
      <h2>1. Who we are</h2>
      <p>
        {BRAND.siteName} ("we", "us", "our") is operated by {C.company}. We are the data controller
        for the personal data described in this policy. Questions about privacy can be sent to{" "}
        <a href={`mailto:${C.email}`}>{C.email}</a>.
      </p>

      <h2>2. Data we collect</h2>
      <ul>
        <li>
          <strong>Account data:</strong> name, email address and password (stored hashed) when you
          create an account.
        </li>
        <li>
          <strong>Order data:</strong> products purchased, billing name and address, order history
          and licence keys. Card details are entered on the payment provider's secure page; we never
          see or store full card numbers.
        </li>
        <li>
          <strong>Support data:</strong> messages, screenshots and files you send us.
        </li>
        <li>
          <strong>Usage data:</strong> IP address, browser type, pages viewed, referring site and
          clicks on buy buttons, collected through server logs and cookies.
        </li>
      </ul>

      <h2>3. How we use your data</h2>
      <ul>
        <li>
          To process orders, deliver downloads and manage licences (performance of a contract).
        </li>
        <li>To answer support requests (performance of a contract and legitimate interest).</li>
        <li>To keep the site secure and prevent fraud (legitimate interest).</li>
        <li>To measure and improve our pages (legitimate interest, or consent where required).</li>
        <li>To send product news, only if you have opted in. You can unsubscribe at any time.</li>
        <li>To meet tax, accounting and other legal obligations.</li>
      </ul>

      <h2>4. Cookies</h2>
      <p>
        We use essential cookies to keep you signed in and remember your cart. With your consent we
        use Google Analytics cookies to understand how the site is used. They stay off until you
        accept, and you can change your choice at any time under "Cookie settings" at the bottom of
        every page. You can also block or delete cookies in your browser settings; some features may
        then stop working.
      </p>

      <h2>5. Sharing your data</h2>
      <p>We do not sell your personal data. We share it only with:</p>
      <ul>
        <li>Payment and checkout providers that process your order.</li>
        <li>Hosting, email and analytics providers acting on our instructions.</li>
        <li>Authorities, when the law requires it.</li>
      </ul>
      <p>
        Where data is transferred outside your country, we use appropriate safeguards such as
        standard contractual clauses.
      </p>

      <h2>6. How long we keep data</h2>
      <p>
        Order and invoice records are kept for as long as tax law requires (usually 6 to 7 years).
        Account data is kept while your account is active and deleted on request unless we must keep
        it. Server logs are kept for up to 90 days.
      </p>

      <h2>7. Your rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct, delete or export
        your data, to object to or restrict processing, and to withdraw consent. To use these
        rights, email <a href={`mailto:${C.email}`}>{C.email}</a>. You may also complain to your
        local data protection authority.
      </p>

      <h2>8. Security</h2>
      <p>
        The site uses HTTPS encryption, passwords are hashed, and access to personal data is limited
        to staff who need it. No system is perfectly secure, but we act promptly on any incident.
      </p>

      <h2>9. Children</h2>
      <p>
        Our services are for adults aged 18 and over. We do not knowingly collect data from
        children.
      </p>

      <h2>10. Changes to this policy</h2>
      <p>
        We may update this policy. The date at the top shows the latest version. Significant changes
        will be announced on the site or by email.
      </p>

      <h2>11. Contact</h2>
      <p>
        {C.company}. Email: <a href={`mailto:${C.email}`}>{C.email}</a>. See also our{" "}
        <Link to="/terms-and-conditions">Terms and Conditions</Link>.
      </p>
    </InfoPage>
  ),
});
