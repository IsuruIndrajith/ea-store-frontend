import { Fragment, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { focusRing } from "@/components/home/focus";
import { h2Cls, wrapCls } from "@/components/home/shared";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import type { SignalRow } from "@/lib/api";
import { daysInHistory, FIGURES } from "@/lib/home";
import { cn } from "@/lib/utils";

export const h1Cls =
  "text-balance font-display text-[clamp(2.6rem,5vw,4.6rem)] font-semibold leading-none tracking-[-0.04em]";
export const leadCls = "text-pretty text-lg text-muted-foreground";
export const linkCls = `font-medium text-primary underline underline-offset-4 ${focusRing}`;
/** Bottom space of the last section before the footer or a closing band. */
export const endCls = "pb-[clamp(4.75rem,9.4vw,7.75rem)]";
/** Heading on the left, content on the right; one column on phones. */
export const splitCls =
  "grid gap-x-[clamp(2.5rem,6vw,6rem)] gap-y-8 lg:grid-cols-[1fr_1.7fr] [&>*]:min-w-0";

const btn = `inline-flex min-h-14 items-center justify-center rounded-lg px-7 text-[17px] font-semibold transition-colors disabled:opacity-50 ${focusRing}`;
export const btnPrimary = `${btn} bg-primary text-primary-foreground hover:bg-foreground hover:text-background`;
export const btnSoft = `${btn} bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground`;
/** On the hero band, where the soft colour would disappear. */
export const btnPlain = `${btn} bg-background text-foreground hover:bg-primary hover:text-primary-foreground`;
export const chipCls = (on: boolean) =>
  `inline-flex min-h-11 items-center rounded-lg px-4 text-[15px] font-medium transition-colors ${focusRing} ${
    on
      ? "bg-foreground text-background"
      : "bg-background text-foreground hover:bg-secondary hover:text-primary"
  }`;

export interface Crumb {
  label: string;
  /** Omit for plain text (group parents are not pages) and the current page. */
  href?: string;
}

export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={`${c.label}-${i}`}>
              <BreadcrumbItem>
                {last ? (
                  <BreadcrumbPage>{c.label}</BreadcrumbPage>
                ) : c.href ? (
                  <BreadcrumbLink asChild>
                    <Link to={c.href as "/"}>{c.label}</Link>
                  </BreadcrumbLink>
                ) : (
                  <span>{c.label}</span>
                )}
              </BreadcrumbItem>
              {!last && <BreadcrumbSeparator />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/** Tinted band under the header: breadcrumb, H1, intro; `aside` sits at the right on wide screens. */
export function PageHero({
  crumbs,
  heading,
  headingCls = h1Cls,
  intro,
  aside,
  children,
}: {
  crumbs: Crumb[];
  heading: ReactNode;
  headingCls?: string;
  intro?: ReactNode;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="overflow-hidden bg-hero">
      <div
        className={`${wrapCls} flex flex-wrap items-end justify-between gap-x-[clamp(2rem,5vw,5rem)] gap-y-7 pb-[clamp(2.25rem,4.6vw,4.25rem)] pt-[clamp(1.75rem,3vw,2.75rem)]`}
      >
        <div className="min-w-0 flex-[1_1_min(440px,100%)]">
          <Crumbs items={crumbs} />
          <h1 className={cn("mt-4", headingCls)}>{heading}</h1>
          {intro && <p className={`mt-4 max-w-[36em] ${leadCls}`}>{intro}</p>}
          {children}
        </div>
        {aside}
      </div>
    </section>
  );
}

/** Mint band that closes a page. `children` sits next to the title, e.g. a button or a price. */
export function ClosingBand({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bg-mint py-[clamp(3.25rem,6vw,5.25rem)] text-mint-foreground">
      <div className={`${wrapCls} flex flex-wrap items-center justify-between gap-x-12 gap-y-7`}>
        <div className="flex-[1_1_min(520px,100%)]">
          <h2 className="text-balance font-display text-[clamp(2.4rem,5.4vw,4.6rem)] font-semibold leading-none tracking-[-0.042em]">
            {title}
          </h2>
          {note}
        </div>
        {children}
      </div>
    </section>
  );
}

export const mintButton =
  "inline-flex min-h-14 items-center justify-center rounded-lg bg-mint-foreground px-7 text-[17px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-mint";

/** Navy (light) or deep green (dark) full-width block. */
export function DeepBand({ children }: { children: ReactNode }) {
  return (
    <section className="theme-dark surface-deep mt-[clamp(4.75rem,9.4vw,7.75rem)] py-[clamp(3.75rem,7vw,6.25rem)] text-foreground">
      <div className={wrapCls}>{children}</div>
    </section>
  );
}

export function FaqList({
  faqs,
  level = 3,
  title = "Frequently Asked Questions",
}: {
  faqs: { question: string; answer: string }[];
  level?: 2 | 3;
  title?: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  if (!faqs.length) return null;
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <div className={level === 2 ? splitCls : "space-y-5"}>
      <Heading className={level === 2 ? h2Cls : "text-xl font-semibold"}>{title}</Heading>
      <div className="flex flex-col gap-2.5">
        {faqs.map((faq, i) => (
          <div key={i} className="rounded-xl bg-card">
            <button
              type="button"
              aria-expanded={open === i}
              className={`flex w-full items-center justify-between gap-5 rounded-xl px-5 py-4 text-left text-lg font-semibold leading-snug ${focusRing}`}
              onClick={() => setOpen(open === i ? null : i)}
            >
              {faq.question}
              <Plus
                aria-hidden="true"
                className={`size-5 shrink-0 text-primary transition-transform ${open === i ? "rotate-45" : ""}`}
              />
            </button>
            <div
              hidden={open !== i}
              className="space-y-3 text-pretty break-words pb-5 pl-5 pr-14 text-muted-foreground [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer" className={linkCls}>
                      {children}
                    </a>
                  ),
                }}
              >
                {faq.answer}
              </ReactMarkdown>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Name and value rows, e.g. what an EA needs to run. */
export function FactTable({ rows, testId }: { rows: [string, ReactNode][]; testId?: string }) {
  return (
    <dl className="text-[17px]" data-testid={testId}>
      {rows.map(([name, value]) => (
        <div
          key={name}
          className="grid grid-cols-[2fr_3fr] gap-4 border-b py-3.5 leading-snug last:border-b-0"
        >
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="min-w-0 font-semibold [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const figureTone = (label: string) => (label === "Max DD" ? "text-loss-ink" : "");

/** All five figures; three per row on phones. */
export function Figures({
  r,
  className,
  valueCls = "text-[22px]",
}: {
  r: SignalRow;
  className?: string;
  valueCls?: string;
}) {
  return (
    <dl
      data-testid="figures"
      className={cn(
        "grid grid-cols-3 gap-x-3 gap-y-3 sm:grid-cols-[84fr_62fr_72fr_86fr_98fr]",
        className,
      )}
    >
      {FIGURES.map((f) => (
        <div key={f.label}>
          <dt className="whitespace-nowrap text-sm text-muted-foreground">{f.label}</dt>
          <dd
            className={cn(
              "font-display font-semibold leading-tight tracking-[-0.02em]",
              valueCls,
              figureTone(f.label),
            )}
          >
            {f.value(r)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** For cards: three figures, the other two in one line below. */
export function CardFigures({ r, className }: { r: SignalRow; className?: string }) {
  const days = daysInHistory(r);
  const more = [
    r.profit_factor != null && `Profit factor ${r.profit_factor.toFixed(2)}`,
    days != null && `${days.toLocaleString("en-US")} days in history`,
  ].filter(Boolean);
  return (
    <div data-testid="figures" className={className}>
      <dl className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-3">
        {FIGURES.slice(0, 3).map((f) => (
          <div key={f.label} className="flex items-baseline justify-between gap-2 sm:block">
            <dt className="whitespace-nowrap text-[13px] text-muted-foreground">{f.label}</dt>
            <dd className={`font-display font-semibold leading-tight ${figureTone(f.label)}`}>
              {f.value(r)}
            </dd>
          </div>
        ))}
      </dl>
      {more.length > 0 && <p className="mt-1.5 text-sm text-muted-foreground">{more.join(", ")}</p>}
    </div>
  );
}

/** What the figures mean and where they come from, for lists of tools. */
export function FiguresNote({ className }: { className?: string }) {
  return (
    <p className={cn("max-w-[62em] text-pretty text-sm text-muted-foreground", className)}>
      Monthly gain is the average month since the start. Max DD is the deepest fall from the highest
      point. Gain is the total since the start. Profit factor is the money won for every $1 lost.
      n/a means the figure is not known yet. Source: MQL5 signal data.
    </p>
  );
}

/** Steps with one missing: 404 and "could not load". */
export function BrokenStairs({ missing }: { missing: number }) {
  return (
    <div aria-hidden="true" className="grid flex-[1_1_min(460px,100%)] grid-cols-5 items-end">
      {[90, 160, 230, 300, 370].map((h, i) => (
        <div
          key={h}
          style={{ height: h }}
          className={
            i === missing
              ? "border-2 border-b-0 border-dashed border-muted-foreground"
              : i === 4
                ? "bg-mint"
                : "bg-step"
          }
        />
      ))}
    </div>
  );
}

/** Whole-page message with the staircase: 404, failed load, unknown product. */
export function MessagePage({
  heading,
  text,
  missing = 2,
  children,
}: {
  heading: string;
  text: ReactNode;
  missing?: number;
  children: ReactNode;
}) {
  return (
    <div
      className={`${wrapCls} flex min-h-[620px] flex-wrap items-end gap-x-[clamp(2rem,5vw,5rem)] gap-y-10 pt-[clamp(2.5rem,5vw,5rem)]`}
    >
      <div className="flex-[1_1_min(440px,100%)] pb-[clamp(1.25rem,5vw,5rem)]">
        <h1 className={h1Cls}>{heading}</h1>
        <div className={`mt-4 max-w-[28em] ${leadCls}`}>{text}</div>
        <div className="mt-7 flex flex-wrap gap-3.5">{children}</div>
      </div>
      <BrokenStairs missing={missing} />
    </div>
  );
}
