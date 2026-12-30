import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { chipCls, endCls, PageHero } from "@/components/PageParts";
import { focusRing } from "@/components/home/focus";
import { sectionCls, wrapCls } from "@/components/home/shared";
import { BRAND } from "@/config/brand";

const LEGAL_PAGES = [
  { label: "Refund policy", href: "/refund-and-returns-policy" },
  { label: "Terms and conditions", href: "/terms-and-conditions" },
  { label: "Privacy policy", href: "/privacy-policy" },
  { label: "DMCA policy", href: "/dmca-policy" },
] as const;

const isHeading = (n: ReactNode): n is ReactElement<{ id?: string; children?: ReactNode }> =>
  isValidElement(n) && n.type === "h2";

/** Legal pages: title band with links to the others, page contents, readable text column. */
export function InfoPage({
  path,
  heading,
  intro,
  short,
  children,
}: {
  path: (typeof LEGAL_PAGES)[number]["href"];
  heading: string;
  intro: string;
  /** "The short version": a figure and what it stands for. */
  short?: [string, string][];
  /** Every top-level h2 gets a link under "On this page". */
  children: ReactNode;
}) {
  const nodes = Children.toArray(children);
  const headings = nodes.filter(isHeading);
  const idOf = (n: ReactElement) =>
    `section-${headings.indexOf(n as (typeof headings)[number]) + 1}`;
  return (
    <div data-testid="info-page">
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: heading }]}
        heading={heading}
        intro={`${intro} Last updated: ${BRAND.legalUpdated}.`}
      >
        <nav aria-label="Legal pages" className="mt-6 flex flex-wrap gap-2">
          {LEGAL_PAGES.map((p) => (
            <Link
              key={p.href}
              to={p.href}
              aria-current={p.href === path ? "page" : undefined}
              className={chipCls(p.href === path)}
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </PageHero>
      {short && (
        <section className={`${wrapCls} pt-[clamp(2.5rem,5vw,4.5rem)]`}>
          <h2 className="font-sans text-lg font-semibold tracking-normal">The short version</h2>
          <dl className="mt-3.5 grid gap-x-12 gap-y-6 sm:grid-cols-3">
            {short.map(([figure, meaning]) => (
              <div key={figure} className="flex flex-col-reverse justify-end">
                <dt className="mt-1.5 text-[17px] text-muted-foreground">{meaning}</dt>
                <dd className="font-display text-[clamp(2.6rem,4.8vw,4.1rem)] font-semibold leading-none tracking-[-0.045em]">
                  {figure}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section
        className={`${wrapCls} ${short ? sectionCls : "pt-[clamp(2.5rem,5vw,4.5rem)]"} ${endCls} grid items-start gap-x-[clamp(2.5rem,6vw,6rem)] gap-y-9 lg:grid-cols-[270px_minmax(0,46rem)]`}
      >
        <nav aria-label="On this page" className="lg:sticky lg:top-28">
          <p className="mb-1.5 font-semibold">On this page</p>
          {headings.map((h) => (
            <a
              key={h.key}
              href={`#${idOf(h)}`}
              className={`block rounded-sm py-2.5 text-muted-foreground hover:text-primary ${focusRing}`}
            >
              {h.props.children}
            </a>
          ))}
        </nav>
        <div className="space-y-4 text-[17px] leading-relaxed [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_h2]:scroll-mt-28 [&_h2]:pt-7 [&_h2]:font-display [&_h2]:text-[clamp(1.5rem,2.3vw,2rem)] [&_h2]:font-semibold [&_h2]:leading-tight first:[&_h2]:pt-0 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
          {nodes.map((n) => (isHeading(n) ? cloneElement(n, { id: idOf(n) }) : n))}
        </div>
      </section>
    </div>
  );
}
