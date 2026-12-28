import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Plus } from "lucide-react";
import { articleLd, breadcrumbLd, faqLd, pageHead, pickH1 } from "@/lib/seo";
import { setReviewQuery, productQuery, imgUrl, money } from "@/lib/api";
import { toHomeTool } from "@/lib/home";
import { guideInputs, knownFacts, type GuideInput } from "@/lib/mdTable";
import { trackBuyClick } from "@/lib/trackBuyClick";
import { BuyButton } from "@/components/BuyButton";
import { ListingError } from "@/components/ListingView";
import {
  btnPlain,
  btnPrimary,
  ClosingBand,
  DeepBand,
  endCls,
  FactTable,
  FaqList,
  leadCls,
  MessagePage,
  mintButton,
  PageHero,
  splitCls,
} from "@/components/PageParts";
import { RiskWarning } from "@/components/RiskWarning";
import { focusRing } from "@/components/home/focus";
import { ChoiceButtons, h2Cls, sectionCls, wrapCls } from "@/components/home/shared";

const plain = (md?: string | null) =>
  md?.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#*_`>~|-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) || undefined;

export const Route = createFileRoute("/setting-reviews/$slug")({
  validateSearch: (s: Record<string, unknown>) => ({
    preview_token: typeof s["preview_token"] === "string" ? s["preview_token"] : undefined,
  }),
  loaderDeps: ({ search }) => ({ previewToken: search.preview_token }),
  loader: async ({ context, params, deps }) => {
    const sr = await context.queryClient.ensureQueryData(setReviewQuery(params.slug, deps.previewToken));
    if (!sr) throw notFound();
    const product = sr.product_slug
      ? await context.queryClient.ensureQueryData(productQuery(sr.product_slug)).catch(() => null)
      : null;
    return { ...sr, product: product && toHomeTool(product) };
  },
  head: ({ loaderData: sr, match }) => {
    if (!sr) return {};
    const path = `/setting-reviews/${sr.slug}`;
    const title = sr.meta_title ?? sr.h1 ?? "Setting Review";
    const description = sr.meta_description ?? plain(sr.content?.seo_introduction) ?? title;
    return pageHead({
      title,
      description,
      path,
      type: "article",
      image: sr.og_image ?? sr.thumbnail_url,
      robots: sr.robots,
      noindex: match.search.preview_token ? "nofollow" : false,
      ld: [
        breadcrumbLd([{ name: "Setting Reviews", path: "/setting-reviews" }, { name: sr.h1 ?? title, path }]),
        articleLd({ headline: sr.h1 ?? title, path, description, image: sr.og_image ?? sr.thumbnail_url, dateModified: sr.updated_at }),
        ...(sr.content?.faqs?.length ? [faqLd(sr.content.faqs)] : []),
      ],
    });
  },
  component: SettingReviewPage,
  notFoundComponent: () => (
    <MessagePage
      heading="Setting review not found"
      text="The link may be old, or the guide has not been published yet."
    >
      <Link to="/setting-reviews" className={btnPrimary}>
        See all guides
      </Link>
    </MessagePage>
  ),
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
});

// ─── Markdown renderer ────────────────────────────────────────────────────────

export function MD({ md, className, keepLevels }: { md: string; className?: string; keepLevels?: boolean }) {
  if (!md?.trim()) return null;
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => { const H = keepLevels ? "h2" : "h3"; return <H className="text-xl font-bold text-foreground mt-8 mb-3">{children}</H>; },
          h3: ({ children }) => <h3 className="text-lg font-semibold text-foreground mt-6 mb-2">{children}</h3>, // ### sits under an h2 wrapper: never h4
          h4: ({ children }) => <h4 className="text-base font-semibold text-foreground mt-4 mb-1">{children}</h4>,
          p: ({ children }) => <p className="text-base leading-7 text-foreground/90">{children}</p>,
          ul: ({ children }) => <ul className="list-disc list-outside ml-5 space-y-2">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-outside ml-5 space-y-2">{children}</ol>,
          li: ({ children }) => <li className="text-base text-foreground/90 leading-7">{children}</li>,
          strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:opacity-80">{children}</a>
          ),
          img: ({ src, alt }) => (
            <span className="my-4 block">
              <a href={imgUrl(src)} target="_blank" rel="noopener noreferrer" className="block"><img src={imgUrl(src)} alt={alt ?? ""} loading="lazy" className="w-full h-auto object-contain rounded-xl border" /></a>
              {alt && <span className="mt-1.5 block text-center text-xs text-muted-foreground">{alt}</span>}
            </span>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead>{children}</thead>,
          tbody: ({ children }) => <tbody>{children}</tbody>,
          tr: ({ children }) => <tr className="border-b last:border-0 hover:bg-muted/20">{children}</tr>,
          th: ({ children }) => <th className="text-left px-3 py-2 border-b bg-muted/30 font-medium">{children}</th>,
          td: ({ children }) => <td className="px-3 py-2 text-muted-foreground">{children}</td>,
          code: ({ children }) => <code className="rounded bg-muted/40 px-1 py-0.5 text-xs font-mono">{children}</code>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-primary/40 pl-3 italic text-muted-foreground">{children}</blockquote>
          ),
        }}
      >
        {md}
      </ReactMarkdown>
    </div>
  );
}

// ─── Set Files ────────────────────────────────────────────────────────────────

function SetFiles({ files }: { files: Array<{ name: string; body_md?: string }> }) {
  return (
    <div className="flex flex-col gap-2.5">
      {files.map((f, i) => (
        <details key={i} open={i === 0} className="group rounded-xl bg-card">
          <summary
            className={`flex cursor-pointer list-none items-center justify-between gap-5 rounded-xl px-5 py-4 text-lg font-semibold [overflow-wrap:anywhere] [&::-webkit-details-marker]:hidden ${focusRing}`}
          >
            {f.name}
            <Plus
              aria-hidden="true"
              className="size-5 shrink-0 text-primary transition-transform group-open:rotate-45"
            />
          </summary>
          {f.body_md && (
            <div className="px-5 pb-5">
              <MD md={f.body_md} className="space-y-3" />
            </div>
          )}
        </details>
      ))}
    </div>
  );
}

// ─── Set-file screenshot gallery ──────────────────────────────────────────────

/** Editor uploads first, then hub images with section "set_file" only; deduped by url. */
export function mergeSetImages(ct: { editor_images?: { url: string; alt_text?: string }[]; images?: { url: string; alt_text?: string; section?: string }[] }) {
  const seen = new Set<string>();
  const hub = (ct.images ?? []).filter((i) => i?.section === "set_file");
  return [...(ct.editor_images ?? []), ...hub].filter((i) => {
    if (!i?.url || seen.has(i.url)) return false;
    seen.add(i.url);
    return true;
  });
}

export function SetImageGallery({ images, title }: { images: { url: string; alt_text?: string }[]; title: string }) {
  if (!images.length) return null;
  return (
    <div className="space-y-4" data-testid="set-image-gallery">
      <h2 className={h2Cls}>Set File Screenshots</h2>
      {images.map((im) => (
        <a key={im.url} href={im.url} target="_blank" rel="noopener noreferrer" className="block">
          <img src={im.url} alt={im.alt_text || `${title} set file screenshot`} loading="lazy" className="w-full h-auto object-contain rounded-xl border" />
        </a>
      ))}
    </div>
  );
}

// ─── Inputs ───────────────────────────────────────────────────────────────────

const VIEWS = ["All inputs", "Only lot size, stops and risk"] as const;

function Inputs({ inputs }: { inputs: GuideInput[] }) {
  const [view, setView] = useState<(typeof VIEWS)[number]>("All inputs");
  const shown = view === "All inputs" ? inputs : inputs.filter((p) => p.risk);
  return (
    <section id="inputs" className={`${wrapCls} ${sectionCls}`} data-testid="guide-inputs">
      <h2 className={h2Cls}>Every input, explained</h2>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
        <ChoiceButtons
          label="Choose which inputs to show"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
        <p className="inline-flex items-center gap-2 text-[15px] text-muted-foreground">
          <span className="size-3.5 rounded-[3px] bg-loss" />
          Sets lot size, stops or risk
        </p>
      </div>
      <ul className="mt-5 rounded-2xl bg-card px-4 py-1.5 lg:px-7">
        {shown.map((p) => (
          <li
            key={p.name}
            data-testid="guide-input"
            className="grid gap-x-7 gap-y-1 border-b py-4 last:border-b-0 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,2.4fr)] lg:items-center"
          >
            <span className="flex min-w-0 items-center gap-3">
              {p.risk && (
                <span
                  role="img"
                  aria-label="Sets lot size, stops or risk"
                  className="size-3.5 shrink-0 rounded-[3px] bg-loss"
                />
              )}
              <code className="min-w-0 text-base [overflow-wrap:anywhere]">{p.name}</code>
            </span>
            <strong
              className={`min-w-0 font-display font-semibold leading-tight [overflow-wrap:anywhere] ${p.value.length > 12 ? "text-lg" : "text-2xl"}`}
            >
              {p.value}
            </strong>
            <span className="text-pretty text-muted-foreground">{p.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

function Split({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${wrapCls} ${sectionCls}`}>
      <div className={splitCls}>
        <h2 className={h2Cls}>{title}</h2>
        <div>{children}</div>
      </div>
    </section>
  );
}

/** Large step numbers that keep counting when a picture splits the list. */
const stepsCls =
  "[counter-reset:step] [&_ol]:ml-0 [&_ol]:list-none [&_ol]:space-y-5 [&_ol>li]:relative [&_ol>li]:min-h-11 [&_ol>li]:pl-14 [&_ol>li]:text-[17px] [&_ol>li]:[counter-increment:step] [&_ol>li]:before:absolute [&_ol>li]:before:left-0 [&_ol>li]:before:top-0 [&_ol>li]:before:font-display [&_ol>li]:before:text-[42px] [&_ol>li]:before:font-bold [&_ol>li]:before:leading-none [&_ol>li]:before:text-primary [&_ol>li]:before:content-[counter(step)]";

function SettingReviewPage() {
  const sr = Route.useLoaderData();
  const ct = sr.content ?? {};
  const tool = sr.product;
  const heading = pickH1(sr.meta_title, sr.h1) ?? "Setting review";
  const needs = knownFacts(ct.requirements_table);
  const inputs = guideInputs(ct.detailed_parameter_analysis);
  const images = mergeSetImages(ct);

  return (
    <>
      <PageHero
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Setting Reviews", href: "/setting-reviews" },
          { label: tool?.name ?? heading },
        ]}
        heading={heading}
        intro={sr.meta_description}
        aside={
          sr.thumbnail_url && (
            <a
              href={sr.thumbnail_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open the picture in full size"
              className={`block w-full max-w-[620px] flex-[1_1_min(540px,100%)] self-center rounded-3xl ${focusRing}`}
            >
              <img src={sr.thumbnail_url} alt={sr.h1 ?? ""} className="w-full rounded-3xl" />
            </a>
          )
        }
      >
        <div className="mt-6 flex flex-wrap gap-3.5">
          {inputs.length > 0 && (
            <a href="#inputs" className={btnPrimary}>
              Go to the inputs
            </a>
          )}
          {sr.product_slug && (
            <Link
              to="/product/$slug"
              params={{ slug: sr.product_slug }}
              search={{ preview_token: undefined }}
              className={btnPlain}
            >
              Product page
            </Link>
          )}
        </div>
      </PageHero>

      {ct.seo_introduction && (
        <section className={`${wrapCls} pt-[clamp(3rem,5vw,4.5rem)]`}>
          <MD
            md={ct.seo_introduction}
            className="max-w-[46rem] space-y-4 [&_p]:text-lg [&_p]:leading-8"
            keepLevels
          />
        </section>
      )}

      {needs.length > 0 && (
        <Split title="What it needs">
          <FactTable rows={needs} />
        </Split>
      )}

      {inputs.length > 0 && <Inputs inputs={inputs} />}

      {!!ct.set_files?.length && (
        <Split title="Set files">
          <SetFiles files={ct.set_files} />
        </Split>
      )}

      {typeof ct.set_comparison_table === "string" && ct.set_comparison_table.trim() && (
        <Split title="Set files compared">
          <MD md={ct.set_comparison_table} />
        </Split>
      )}

      {images.length > 0 && (
        <div className={`${wrapCls} ${sectionCls}`}>
          <div className="max-w-4xl">
            <SetImageGallery images={images} title={sr.h1 ?? "Set review"} />
          </div>
        </div>
      )}

      {ct.customization_guidance && (
        <Split title="Customization guidance">
          <MD md={ct.customization_guidance} className="space-y-4" />
        </Split>
      )}

      {!!ct.load_set_steps?.length && (
        <Split title="How to load the set file">
          <div className="space-y-10">
            {ct.load_set_steps.map((s, i) => (
              <div key={i}>
                {ct.load_set_steps!.length > 1 && (
                  <p className="mb-3 text-lg font-semibold">{s.platform}</p>
                )}
                <MD md={s.steps} className={`space-y-4 ${stepsCls}`} />
              </div>
            ))}
          </div>
        </Split>
      )}

      {ct.customization_cautions && (
        <DeepBand>
          <div className={splitCls}>
            <h2 className={h2Cls}>Before you change anything</h2>
            <MD
              md={ct.customization_cautions}
              className="space-y-4 [&_li]:text-lg [&_li]:marker:text-primary"
            />
          </div>
        </DeepBand>
      )}

      {ct.config_strengths_limitations && (
        <Split title="Strengths and limits">
          <MD md={ct.config_strengths_limitations} className="space-y-4" />
        </Split>
      )}

      {ct.who_should_use && (
        <Split title="Who should use this">
          {typeof ct.who_should_use === "string" ? (
            <MD md={ct.who_should_use} className="space-y-4" />
          ) : (
            <ul className="ml-5 list-disc space-y-2">
              {(ct.who_should_use as string[]).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          )}
        </Split>
      )}

      {ct.final_verdict && (
        <Split title="Our verdict">
          <MD
            md={ct.final_verdict}
            className="space-y-4 [&_p]:text-[clamp(1.15rem,1.7vw,1.4rem)] [&_p]:leading-normal"
          />
        </Split>
      )}

      {!!ct.faqs?.length && (
        <section className={`${wrapCls} ${sectionCls}`}>
          <FaqList faqs={ct.faqs} level={2} />
        </section>
      )}

      {ct.risk_disclaimer && (
        <div className={`${wrapCls} ${sectionCls}`}>
          <MD md={ct.risk_disclaimer} className="max-w-[46rem] [&_p]:text-sm [&_p]:leading-6" />
        </div>
      )}

      <div className={endCls} />
      {tool?.buyUrl ? (
        <ClosingBand
          title="Don't have the EA yet?"
          note={<RiskWarning className="mt-4 max-w-[46em] text-mint-foreground" />}
        >
          <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
            <p className="font-display text-4xl font-semibold leading-none">
              {money(tool.salePrice)}{" "}
              {tool.price > tool.salePrice && (
                <s className="font-sans text-base font-normal">{money(tool.price)}</s>
              )}
            </p>
            <BuyButton
              buyUrl={tool.buyUrl}
              eaName={tool.name}
              variant="onMint"
              className="min-w-[180px]"
              onBeforeNavigate={() => trackBuyClick(tool.slug, "listing_card")}
            />
          </div>
        </ClosingBand>
      ) : (
        <ClosingBand title="Read another guide">
          <Link to="/setting-reviews" className={mintButton}>
            See all guides
          </Link>
        </ClosingBand>
      )}
    </>
  );
}
