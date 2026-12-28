import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useState } from "react";
import { focusRing } from "@/components/home/focus";
import { ChoiceButtons, h2Cls, sectionCls, wrapCls } from "@/components/home/shared";
import { endCls, leadCls, linkCls, PageHero, splitCls } from "@/components/PageParts";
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

const NEED = {
  "An order": ["Your order number", "The email you used at checkout"],
  "Installing an EA": [
    "The EA name and version",
    "Your platform, MT4 or MT5, and your broker",
    "Screenshots of the Experts and Journal tabs in MetaTrader",
  ],
  "A refund": [
    "Your order number and checkout email",
    "A short description of the problem, with screenshots if you can",
  ],
};
type Topic = keyof typeof NEED;

const bigLink = `inline-block py-1 font-display text-[clamp(1.6rem,6vw,5.4rem)] font-semibold leading-[1.1] tracking-[-0.045em] text-primary underline decoration-[3px] underline-offset-[0.14em] [overflow-wrap:anywhere] ${focusRing}`;

function ContactPage() {
  const [topic, setTopic] = useState<Topic>("An order");
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Contact Us" }]}
        heading="Talk to our support team"
        intro={`Open ${C.hours}. We respond immediately, and Telegram is the fastest.`}
      >
        <div className="mt-[clamp(2.1rem,4.6vw,4.25rem)] flex flex-col gap-[clamp(1.25rem,2.6vw,2.25rem)]">
          <div>
            <p className="text-[17px] font-semibold">Telegram</p>
            <a href={C.telegramUrl} target="_blank" rel="noopener noreferrer" className={bigLink}>
              {C.telegram}
            </a>
          </div>
          <div>
            <p className="text-[17px] font-semibold">Email</p>
            <a href={`mailto:${C.email}`} className={bigLink}>
              {C.email}
            </a>
          </div>
        </div>
      </PageHero>

      <section
        className={`${wrapCls} ${sectionCls} grid gap-x-[clamp(2.5rem,6vw,6rem)] gap-y-8 lg:grid-cols-[1fr_1.2fr]`}
      >
        <div>
          <h2 className={h2Cls}>What is it about?</h2>
          <p className={`mt-3.5 ${leadCls}`}>
            Pick one to see what to send, so we can answer in one go.
          </p>
          <div className="mt-6">
            <ChoiceButtons
              label="Topic"
              options={Object.keys(NEED) as Topic[]}
              value={topic}
              onChange={setTopic}
            />
          </div>
        </div>
        <div
          aria-live="polite"
          className="min-h-[230px] rounded-2xl bg-card p-[clamp(1.4rem,2.8vw,2.4rem)]"
        >
          <h3 className="text-2xl font-semibold">Please include</h3>
          <ul className="mt-4 space-y-3.5 text-lg">
            {NEED[topic].map((n) => (
              <li key={n} className="flex gap-3">
                <Check className="mt-1 size-[22px] shrink-0 text-primary" aria-hidden="true" />
                {n}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${wrapCls} ${sectionCls} ${endCls}`}>
        <div className={splitCls}>
          <h2 className={h2Cls}>What we cannot help with</h2>
          <div className="space-y-4 text-lg">
            <p className="text-pretty">
              We do not give personal investment advice or manage accounts. We will never ask for
              your trading account password.
            </p>
            <p className="flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/refund-and-returns-policy" className={linkCls}>
                Refund policy
              </Link>
              <Link to="/terms-and-conditions" className={linkCls}>
                Terms and conditions
              </Link>
              <Link to="/privacy-policy" className={linkCls}>
                Privacy policy
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
