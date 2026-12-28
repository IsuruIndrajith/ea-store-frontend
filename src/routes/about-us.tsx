import { createFileRoute, Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { h2Cls, sectionCls, wrapCls } from "@/components/home/shared";
import {
  ClosingBand,
  DeepBand,
  endCls,
  leadCls,
  linkCls,
  mintButton,
  PageHero,
  splitCls,
} from "@/components/PageParts";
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

const CHECKS = [
  ["Live results", "Public signals and third-party statistics"],
  ["Backtests", "Useful, but easy to make look good"],
  ["Drawdown", "How far the account fell"],
  ["Trading logic", "What makes it open and close a trade"],
  ["Documentation", "How well the vendor explains it"],
];

const WILL_NOT = [
  ["Promise you a profit", "Forex trading is risky, and every review says so."],
  ["Rush you with a fake countdown", "No invented scarcity either."],
  ["Hide the price or the refund rules", "Both are easy to find before you pay."],
  [
    "Ask for your trading password",
    "We do not manage accounts or give personal investment advice.",
  ],
];

function AboutPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "About Us" }]}
        heading="Sales pages promise a lot. We look at the results."
        headingCls="max-w-[13em] text-balance font-display text-[clamp(2.75rem,7vw,6.5rem)] font-semibold leading-[0.96] tracking-[-0.05em]"
        intro={INTRO}
      />
      <section className={`${wrapCls} ${sectionCls}`}>
        <div className={splitCls}>
          <h2 className={h2Cls}>Who we are</h2>
          <p className="text-pretty text-[clamp(1.2rem,1.8vw,1.5rem)] leading-normal">
            {BRAND.name} is operated by {BRAND.contact.company}, a small team of traders, developers
            and analysts who have spent years testing automated trading systems. We started this
            site because reliable information about trading robots was hard to find.
          </p>
        </div>
      </section>

      <section className={`${wrapCls} ${sectionCls}`}>
        <div className="flex flex-wrap items-end justify-between gap-x-14 gap-y-4">
          <h2 className={`${h2Cls} flex-[1_1_min(420px,100%)]`}>What we check, in order</h2>
          <p className={`flex-[1_1_min(380px,100%)] ${leadCls}`}>
            A live track record comes first. A high rank means an EA did well in our checks. It is
            never a promise of future profit.
          </p>
        </div>
        <ol className="mt-10 flex flex-col gap-1.5">
          {CHECKS.map(([name, text], i) => (
            <li
              key={name}
              style={{ width: `max(${100 - i * 14}%, min(225px, 100%))` }}
              className={`rounded-md px-4 py-4 lg:px-7 ${i === 0 ? "bg-mint text-mint-foreground" : "bg-step text-white"}`}
            >
              <h3 className="text-[clamp(1.25rem,2vw,1.75rem)] font-semibold leading-tight">
                {name}
              </h3>
              <p className="mt-0.5">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <DeepBand>
        <h2 className={h2Cls}>What we will not do</h2>
        <ul className="mt-10 grid gap-x-16 gap-y-7 md:grid-cols-2">
          {WILL_NOT.map(([name, text]) => (
            <li key={name} className="flex gap-4">
              <X className="mt-0.5 size-[26px] shrink-0 text-loss" aria-hidden="true" />
              <div>
                <h3 className="text-2xl font-semibold leading-tight">{name}</h3>
                <p className="mt-1 text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </DeepBand>

      <section className={`${wrapCls} ${sectionCls} ${endCls}`}>
        <div className={splitCls}>
          <h2 className={h2Cls}>How the site pays for itself</h2>
          <div className="space-y-4 text-lg">
            <p className="text-pretty">
              We sell licences and downloads for the tools we list. You pay through a secure
              checkout, and our team supports you after the purchase. Our{" "}
              <Link to="/setting-reviews" className={linkCls}>
                setting reviews
              </Link>{" "}
              are free to read.
            </p>
            <p className="flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/refund-and-returns-policy" className={linkCls}>
                Read the refund policy
              </Link>
              <Link to="/privacy-policy" className={linkCls}>
                How we handle your data
              </Link>
            </p>
            <RiskWarning />
          </div>
        </div>
      </section>
      <ClosingBand title="Have a question?">
        <Link to="/contact-us" className={mintButton}>
          Contact us
        </Link>
      </ClosingBand>
    </>
  );
}
