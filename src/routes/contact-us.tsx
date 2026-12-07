import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Mail, Send } from "lucide-react";
import { InfoPage } from "@/components/InfoPage";
import { BRAND } from "@/config/brand";
import { breadcrumbLd, organizationLd, pageHead } from "@/lib/seo";

const C = BRAND.contact;
const INTRO = `Have a question about an Expert Advisor, your order or a licence? Our support team responds immediately and is available 24/7.`;

export const Route = createFileRoute("/contact-us")({
  head: () =>
    pageHead({
      title: "Contact Us",
      description: INTRO,
      path: "/contact-us",
      ld: [
        {
          ...organizationLd(),
          email: C.email,
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer support",
            email: C.email,
            url: C.telegramUrl,
            availableLanguage: "English",
            hoursAvailable: "Mo-Su 00:00-23:59",
          },
        },
        breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Contact Us", path: "/contact-us" },
        ]),
      ],
    }),
  component: ContactPage,
});

const card = "flex gap-4 rounded-2xl border border-border/60 bg-card p-5";

function ContactPage() {
  const rows = [
    { icon: Mail, label: "Email", value: <a href={`mailto:${C.email}`}>{C.email}</a> },
    {
      icon: Send,
      label: "Telegram (fastest)",
      value: (
        <a href={C.telegramUrl} target="_blank" rel="noopener noreferrer">
          {C.telegram}
        </a>
      ),
    },
    { icon: Clock, label: "Support hours", value: `${C.hours}. We respond immediately.` },
  ];
  return (
    <InfoPage heading="Contact Us" intro={INTRO}>
      <div className="grid gap-4 sm:grid-cols-3">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className={card}>
            <Icon className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div>
              <p className="text-sm font-semibold">{label}</p>
              <div className="mt-1 text-sm text-muted-foreground">{value}</div>
            </div>
          </div>
        ))}
      </div>

      <h2>To help us answer faster</h2>
      <ul>
        <li>For order questions, include your order number and the email used at checkout.</li>
        <li>
          For installation help, tell us the EA name, version, platform (MT4 or MT5) and broker.
        </li>
        <li>
          Screenshots of the Experts and Journal tabs in MetaTrader help us find problems quickly.
        </li>
      </ul>

      <h2>Refunds and policies</h2>
      <p>
        Before requesting a refund, please read our{" "}
        <Link to="/refund-and-returns-policy">Refund and Returns Policy</Link>. You can also review
        our <Link to="/terms-and-conditions">Terms and Conditions</Link> and{" "}
        <Link to="/privacy-policy">Privacy Policy</Link>.
      </p>
      <p className="text-sm text-muted-foreground">
        We do not provide personal investment advice or manage accounts, and we will never ask for
        your trading account password.
      </p>
    </InfoPage>
  );
}
