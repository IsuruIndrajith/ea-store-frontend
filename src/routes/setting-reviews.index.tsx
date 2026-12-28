import { breadcrumbLd, pageHead } from "@/lib/seo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { setReviewsQuery, type SetReview } from "@/lib/api";
import { guideInputs } from "@/lib/mdTable";
import { focusRing } from "@/components/home/focus";
import { h2Cls, sectionCls, wrapCls } from "@/components/home/shared";
import { ListingError } from "@/components/ListingView";
import {
  ClosingBand,
  endCls,
  leadCls,
  linkCls,
  mintButton,
  PageHero,
} from "@/components/PageParts";
import { ProductArt } from "@/components/ProductCard";

export const Route = createFileRoute("/setting-reviews/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(setReviewsQuery()),
  head: ({ loaderData }) =>
    pageHead({
      title: "Setting Reviews",
      description:
        "In-depth configuration guides and setting reviews for Forex Expert Advisors. Learn exactly how to set up and optimise every EA parameter.",
      path: "/setting-reviews",
      noindex: loaderData?.length === 0,
      ld: [breadcrumbLd([{ name: "Setting Reviews", path: "/setting-reviews" }])],
    }),
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
  component: SettingReviewsPage,
});

const guideLink = (sr: SetReview) => ({
  to: "/setting-reviews/$slug" as const,
  params: { slug: sr.slug },
  search: { preview_token: undefined },
});
/** "Hedgehog MT5 Settings - Complete SET File Guide" -> "Hedgehog MT5 Settings" */
const shortTitle = (sr: SetReview) => (sr.h1 ?? sr.meta_title ?? sr.slug).split(" - ")[0]!;

/** Numbers that set the trade size or the risk, short enough to be read at a glance. */
const keyNumbers = (sr: SetReview) =>
  guideInputs(sr.content?.detailed_parameter_analysis)
    .filter((i) => i.risk && /^\d+(\.\d+)?%?$/.test(i.value) && Number.parseFloat(i.value) > 0)
    .slice(0, 4);

function Featured({ sr }: { sr: SetReview }) {
  const numbers = keyNumbers(sr);
  return (
    <article className="theme-dark surface-deep grid overflow-hidden rounded-[20px] text-foreground lg:grid-cols-[2fr_3fr]">
      <img
        src={sr.thumbnail_url}
        alt=""
        className="aspect-[1.3/1] h-full w-full object-cover lg:aspect-square"
      />
      <div className="flex min-w-0 flex-col justify-center p-[clamp(1.5rem,3.4vw,3rem)]">
        <h2 className={h2Cls}>{shortTitle(sr)}</h2>
        <p className={`mt-3 max-w-[34em] ${leadCls}`}>
          These inputs decide the size of a trade or how much it can lose.
        </p>
        <dl className="mt-6 grid grid-cols-2 gap-x-7 gap-y-5 xl:grid-cols-4">
          {numbers.map((n) => (
            <div key={n.name} className="flex min-w-0 flex-col-reverse justify-end">
              <dt className="text-[15px] leading-snug text-muted-foreground [overflow-wrap:anywhere]">
                {n.name}
              </dt>
              <dd className="font-display text-[42px] font-semibold leading-tight tracking-[-0.03em]">
                {n.value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            {...guideLink(sr)}
            className={`inline-flex min-h-14 items-center rounded-lg bg-mint px-7 text-[17px] font-semibold text-mint-foreground transition-colors hover:bg-white ${focusRing}`}
          >
            Read the guide
          </Link>
          {sr.product_slug && (
            <Link
              to="/product/$slug"
              params={{ slug: sr.product_slug }}
              search={{ preview_token: undefined }}
              className={`rounded-sm underline underline-offset-4 ${focusRing}`}
            >
              View the EA
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

function GuideRow({ sr }: { sr: SetReview }) {
  const title = shortTitle(sr);
  return (
    <li className="flex min-w-0 items-center gap-5" data-testid="guide-row">
      <ProductArt
        src={sr.thumbnail_url}
        name={title}
        className="w-[clamp(6.25rem,12vw,10rem)] shrink-0 p-3 text-base"
      />
      <div className="min-w-0">
        <h3 className="text-[22px] font-semibold leading-tight">
          <Link
            {...guideLink(sr)}
            className={`rounded-sm transition-colors hover:text-primary ${focusRing}`}
          >
            {title}
          </Link>
        </h3>
        {sr.meta_description && (
          <p className="mt-1.5 line-clamp-3 text-pretty text-muted-foreground">
            {sr.meta_description}
          </p>
        )}
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
          <Link {...guideLink(sr)} aria-label={`Read the guide: ${title}`} className={linkCls}>
            Read the guide
          </Link>
          {sr.product_slug && (
            <Link
              to="/product/$slug"
              params={{ slug: sr.product_slug }}
              search={{ preview_token: undefined }}
              aria-label={`View the EA: ${title}`}
              className={linkCls}
            >
              View the EA
            </Link>
          )}
        </p>
      </div>
    </li>
  );
}

function SettingReviewsPage() {
  const { data: reviews } = useSuspenseQuery(setReviewsQuery());
  const [q, setQ] = useState("");
  const featured = reviews.find((r) => r.thumbnail_url && keyNumbers(r).length >= 3);
  const found = reviews.filter((r) =>
    `${r.h1 ?? ""} ${r.meta_title ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "Setting Reviews" }]}
        heading="Setting Reviews"
        intro="Know the settings before you press start. A plain guide for each EA: what the inputs do, which ones change your risk, and how to load a set file."
      />
      {reviews.length === 0 ? (
        <div className={`${wrapCls} pt-12 ${endCls}`}>
          <p className="rounded-2xl bg-card p-[clamp(1.75rem,4vw,3.25rem)] text-lg text-muted-foreground">
            No setting reviews published yet. Check back soon.
          </p>
        </div>
      ) : (
        <>
          {featured && (
            <section className={`${wrapCls} pt-[clamp(2.5rem,5vw,4.5rem)]`}>
              <Featured sr={featured} />
            </section>
          )}
          <section
            className={`${wrapCls} ${featured ? sectionCls : "pt-[clamp(2.5rem,5vw,4.5rem)]"} ${endCls}`}
          >
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
              <h2 className={h2Cls}>All guides</h2>
              <label className="w-full font-semibold sm:w-[360px]">
                Find your EA
                <input
                  type="search"
                  placeholder="Hedgehog"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className={`mt-2 min-h-12 w-full rounded-lg border border-input bg-background px-3.5 text-base font-normal ${focusRing}`}
                />
              </label>
            </div>
            <ul className="mt-9 grid gap-x-12 gap-y-9 lg:grid-cols-2">
              {found.map((sr) => (
                <GuideRow key={sr.slug} sr={sr} />
              ))}
            </ul>
            <p role="status" className="text-lg text-muted-foreground">
              {found.length === 0 && "No guide for that name yet. Clear the box to see them all."}
            </p>
          </section>
        </>
      )}
      <ClosingBand title="Still choosing an EA?">
        <Link to="/live-signal-ea" search={{ sort: undefined }} className={mintButton}>
          See the ranking
        </Link>
      </ClosingBand>
    </>
  );
}
