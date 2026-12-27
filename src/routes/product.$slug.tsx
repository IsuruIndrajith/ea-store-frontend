import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, ExternalLink } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { breadcrumbLd, faqLd, pageHead, pickH1, productLd } from "@/lib/seo";
import {
  eaCategoriesQuery,
  imgUrl,
  money,
  optionalRankings,
  productQuery,
  productsQuery,
} from "@/lib/api";
import type {
  ProductExtended,
  ProductImage,
  SetFile,
  SetReviewData,
  SignalRow,
} from "@/lib/api";
import { shortDate } from "@/lib/format";
import { shortPct, toHomeTool } from "@/lib/home";
import { knownFacts, splitSections } from "@/lib/mdTable";
import { trackBuyClick } from "@/lib/trackBuyClick";
import { cn } from "@/lib/utils";
import { focusRing } from "@/components/home/focus";
import { h2Cls, Price, sectionCls, wrapCls } from "@/components/home/shared";
import { BuyButton } from "@/components/BuyButton";
import { BuyButtonSticky } from "@/components/BuyButtonSticky";
import { EaSku } from "@/components/EaSku";
import { ListingError } from "@/components/ListingView";
import {
  barScale,
  btnPrimary,
  btnSoft,
  ClosingBand,
  Crumbs,
  DeepBand,
  endCls,
  FactTable,
  FaqList,
  h1Cls,
  leadCls,
  linkCls,
  MessagePage,
  mintButton,
  splitCls,
} from "@/components/PageParts";
import { ProductArt, ProductRow } from "@/components/ProductCard";
import { RiskWarning } from "@/components/RiskWarning";
import { LiveSignalLink } from "@/components/SignalRankings";

export const Route = createFileRoute("/product/$slug")({
  validateSearch: (s: Record<string, unknown>) => ({
    preview_token: typeof s["preview_token"] === "string" ? s["preview_token"] : undefined,
  }),
  loaderDeps: ({ search }) => ({ previewToken: search.preview_token }),
  loader: async ({ context, params, deps }) => {
    const p = await context.queryClient.ensureQueryData(
      productQuery(params.slug, deps.previewToken),
    );
    if (!p) throw notFound();
    const all = await context.queryClient.ensureQueryData(productsQuery());
    const rankings = await optionalRankings(context.queryClient);
    const related = all
      .filter((x) => x.id !== p.id && x.categories.some((c) => p.categories.includes(c)))
      // Tools you can buy come first; the store order stays otherwise.
      .sort((a, b) => Number(!!b.buy_url) - Number(!!a.buy_url))
      .slice(0, 4)
      .map((x) => {
        const rank = rankings?.find((r) => r.product.slug === x.slug)?.rank;
        return { tool: toHomeTool(x), note: rank ? `Number ${rank} in the live ranking` : undefined };
      });
    return { ...p, related, live: rankings?.find((r) => r.product.slug === p.slug) ?? null };
  },
  head: ({ loaderData: p, match }) => {
    if (!p) return {};
    const path = `/product/${p.slug}`;
    const title = p.meta_title ?? `${p.name} ${p.version}`;
    const image = p.og_image ?? p.thumbnail_url;
    return pageHead({
      title,
      description: p.meta_description ?? p.short_description ?? p.description?.slice(0, 160) ?? title,
      path,
      type: "product",
      image,
      robots: p.robots,
      noindex: match.search.preview_token ? "nofollow" : false,
      ld: [
        breadcrumbLd([{ name: "Tools", path: "/tools" }, { name: p.name, path }]),
        productLd({ name: p.name, description: p.short_description ?? p.meta_description, image, buy_url: p.buy_url, sale_price: p.sale_price, sku: p.sku }),
        ...(p.extended?.faqs?.length ? [faqLd(p.extended.faqs)] : []),
      ],
    });
  },
  component: ProductPage,
  notFoundComponent: () => (
    <MessagePage
      heading="Product not found"
      text="The link may be old, or the tool may no longer be listed."
    >
      <Link to="/tools" className={btnPrimary}>
        See all tools
      </Link>
    </MessagePage>
  ),
  errorComponent: ({ error }) => <ListingError error={error as Error} />,
});

// ─── Sub-components ──────────────────────────────────────────────────────────

/** Drops a `## FAQ`-style section (to the next `##` or the end) so the structured FaqList is the only FAQ. */
export function stripFaqSection(md: string): string {
  return md.replace(/^##[ \t]+(?:frequently asked questions|faqs?)[ \t]*:?[ \t]*\r?\n[\s\S]*?(?=^##[ \t]|(?![\s\S]))/gim, "");
}

function BulletList({ items, className }: { items: unknown[]; className?: string }) {
  if (!items?.length) return null;
  return (
    <ul className={`space-y-2 ${className ?? ""}`}>
      {items.map((item, i) => {
        const text =
          typeof item === "string"
            ? item
            : ((item as Record<string, unknown>)?.["title"] ??
              (item as Record<string, unknown>)?.["text"] ??
              (item as Record<string, unknown>)?.["step"] ??
              "") as string;
        return (
          <li key={i} className="flex gap-3 text-[17px]">
            <Check className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span>{text}</span>
          </li>
        );
      })}
    </ul>
  );
}

function SimpleTable({ rows }: { rows: Record<string, unknown>[] }) {
  if (!rows?.length) return null;
  const first = rows[0];
  if (!first) return null;
  const keys = Object.keys(first);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>
            {keys.map((k) => (
              <th
                key={k}
                className="text-left px-3 py-2 border-b bg-muted/30 font-medium capitalize"
              >
                {k.replace(/_/g, " ")}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b last:border-0 hover:bg-muted/20">
              {keys.map((k) => (
                <td key={k} className="px-3 py-2 text-muted-foreground">
                  {String(row[k] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Image gallery ────────────────────────────────────────────────────────────

export function ImageGallery({ images }: { images: ProductImage[] }) {
  const [active, setActive] = useState(0);
  if (!images.length) return null;
  const main = images[active];
  if (!main) return null;
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl bg-card">
        <a href={imgUrl(main.url)} target="_blank" rel="noopener noreferrer" className="block">
          <img
            src={imgUrl(main.url)}
            alt={main.alt_text || main.caption || "Product image"}
            loading="lazy"
            className="w-full h-auto object-contain"
          />
        </a>
        {main.caption && (
          <p className="px-4 py-3 text-sm text-muted-foreground">{main.caption}</p>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === active}
              onClick={() => setActive(i)}
              className={`h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl border-[3px] transition-colors ${focusRing} ${
                i === active ? "border-primary" : "border-transparent"
              }`}
            >
              <img
                src={imgUrl(img.url)}
                alt={img.alt_text || `Picture ${i + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Markdown renderer ───────────────────────────────────────────────────────

export function MarkdownBlock({ md, className, keepLevels }: { md: string; className?: string; keepLevels?: boolean }) {
  if (!md?.trim()) return null;
  return (
    <div className={`prose-ea space-y-3 ${className ?? ""}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => {
            const H = keepLevels ? "h2" : "h3";
            return <H className="text-xl font-bold text-foreground mt-8 mb-3">{children}</H>;
          },
          h3: ({ children }) => {
            const H = keepLevels ? "h3" : "h4";
            return <H className="text-lg font-semibold text-foreground mt-6 mb-2">{children}</H>;
          },
          h4: ({ children }) => {
            const H = keepLevels ? "h4" : "h5";
            return <H className="text-base font-semibold text-foreground mt-4 mb-1">{children}</H>;
          },
          p: ({ children }) => (
            <p className="text-base leading-7 text-foreground/90">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc list-outside ml-5 space-y-2">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-outside ml-5 space-y-2">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="text-base text-foreground/90 leading-7">{children}</li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:opacity-80">
              {children}
            </a>
          ),
          // Spans, because markdown puts the picture inside a <p>.
          img: ({ src, alt }) => (
            <span className="my-4 block">
              <a href={imgUrl(src)} target="_blank" rel="noopener noreferrer" className="block">
                <img
                  src={imgUrl(src)}
                  alt={alt ?? ""}
                  loading="lazy"
                  className="w-full h-auto object-contain rounded-xl border"
                />
              </a>
              {alt && (
                <span className="mt-1.5 block text-center text-xs text-muted-foreground">
                  {alt}
                </span>
              )}
            </span>
          ),
          table: ({ children }) => (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead>{children}</thead>,
          tbody: ({ children }) => <tbody>{children}</tbody>,
          tr: ({ children }) => (
            <tr className="border-b last:border-0 hover:bg-muted/20">{children}</tr>
          ),
          th: ({ children }) => (
            <th className="text-left px-3 py-2 border-b bg-muted/30 font-medium">{children}</th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 text-muted-foreground">{children}</td>
          ),
          code: ({ children }) => (
            <code className="rounded bg-muted/40 px-1 py-0.5 text-xs font-mono">{children}</code>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-primary/40 pl-3 italic text-muted-foreground">
              {children}
            </blockquote>
          ),
        }}
      >
        {md}
      </ReactMarkdown>
    </div>
  );
}

// ─── Tab contents ─────────────────────────────────────────────────────────────

const sectionGap = "pt-[clamp(3.25rem,6.4vw,5.5rem)]";

function DescriptionSection({ title, body }: { title: string | null; body: string }) {
  const text = <MarkdownBlock md={body} keepLevels className="max-w-[46rem]" />;
  if (!title)
    return <section className={`${wrapCls} ${sectionGap}`}>{text}</section>;
  const split = (
    <div className={splitCls}>
      <h2 className="text-balance font-display text-[clamp(1.9rem,3.2vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.03em]">
        {title}
      </h2>
      {text}
    </div>
  );
  // The one section a buyer should not miss.
  return /before (you )?buy/i.test(title) ? (
    <DeepBand>{split}</DeepBand>
  ) : (
    <section className={`${wrapCls} ${sectionGap}`}>{split}</section>
  );
}

export function DescriptionTab({ ext, description }: { ext?: ProductExtended | undefined; description: string }) {
  // AI-generated markdown description takes priority
  if (ext?.description_md) {
    const md = ext.faqs?.length ? stripFaqSection(ext.description_md) : ext.description_md;
    return (
      <>
        {splitSections(md).map((s, i) => (
          <DescriptionSection key={i} {...s} />
        ))}
        {ext.telegram_support_line && (
          <p className={`${wrapCls} ${sectionGap} text-lg text-muted-foreground`}>
            {ext.telegram_support_line}
          </p>
        )}
        {!!ext.faqs?.length && (
          <section className={`${wrapCls} ${sectionCls}`}>
            <FaqList faqs={ext.faqs} level={2} />
          </section>
        )}
      </>
    );
  }

  // Legacy manually-filled structure
  if (!ext?.intro && !ext?.key_features && !ext?.why_buy_this) {
    return description ? (
      <div className={`${wrapCls} ${sectionGap}`}>
        <MarkdownBlock md={description} className="max-w-[46rem]" />
      </div>
    ) : null;
  }
  return (
    <div className={`${wrapCls} ${sectionGap} space-y-10 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:font-semibold`}>
      {ext.intro && (
        <section>
          <p className="text-base leading-7 text-foreground/90">{ext.intro}</p>
        </section>
      )}
      {ext.first_hand_test_results && (
        <section>
          <h2 className="text-xl font-bold text-foreground mb-3">First-Hand Test Results</h2>
          <p className="text-base leading-7 text-foreground/90">{ext.first_hand_test_results}</p>
        </section>
      )}
      {!!ext.key_features?.length && (
        <section>
          <h2 className="font-semibold text-foreground mb-3">Key Features</h2>
          <BulletList items={ext.key_features} />
        </section>
      )}
      {!!ext.why_buy_this?.length && (
        <section>
          <h2 className="font-semibold text-foreground mb-3">Why Buy This EA?</h2>
          <BulletList items={ext.why_buy_this} />
        </section>
      )}
      {ext.honest_limitation && (
        <section>
          <h2 className="font-semibold text-foreground mb-2">Honest Limitations</h2>
          <p className="leading-relaxed text-muted-foreground">{ext.honest_limitation}</p>
        </section>
      )}
      {ext.why_different && (
        <section>
          <h2 className="font-semibold text-foreground mb-2">What Makes It Different</h2>
          <p className="leading-relaxed text-muted-foreground">{ext.why_different}</p>
        </section>
      )}
      {!!ext.strategy_logic?.length && (
        <section>
          <h2 className="font-semibold text-foreground mb-3">Strategy Logic</h2>
          <BulletList items={ext.strategy_logic} />
        </section>
      )}
      {!!ext.risk_controls?.length && (
        <section>
          <h2 className="font-semibold text-foreground mb-3">Risk Controls</h2>
          <BulletList items={ext.risk_controls} />
        </section>
      )}
      {ext.is_it_worth_it && (
        <section className="rounded-xl border bg-card p-5">
          <h2 className="font-semibold text-foreground mb-2">Is It Worth It?</h2>
          <p className="leading-relaxed text-muted-foreground">{ext.is_it_worth_it}</p>
        </section>
      )}
      {ext.risk_disclaimer_line && (
        <p className="text-xs text-muted-foreground border-t pt-4">{ext.risk_disclaimer_line}</p>
      )}
      {!!ext.faqs?.length && <FaqList faqs={ext.faqs} level={2} />}
    </div>
  );
}

/** The title band already shows the first three features. */
function MoreFeatures({ features, ext }: { features: string[]; ext?: ProductExtended | undefined }) {
  const table = ext?.optimized_settings_table;
  if (features.length <= 3 && !table?.length) return null;
  return (
    <section className={`${wrapCls} ${sectionCls}`}>
      <div className={splitCls}>
        <h2 className={h2Cls}>What it does</h2>
        <div className="space-y-10">
          {features.length > 3 && <BulletList items={features} />}
          {!!table?.length && (
            <div>
              <h3 className="mb-3 text-xl font-semibold">Optimized settings</h3>
              <SimpleTable rows={table} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** The whole settings review, for products whose guide has no page of its own yet. */
function SetReview({ sr }: { sr: SetReviewData }) {
  const renderTableField = (value: string | Record<string, unknown>[] | undefined) => {
    if (!value) return null;
    return typeof value === "string"
      ? <MarkdownBlock md={value} />
      : <SimpleTable rows={value} />;
  };

  return (
    <div className="max-w-4xl space-y-10">
      {sr.seo_introduction && <MarkdownBlock md={sr.seo_introduction} />}

      {sr.specs_table != null && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">EA Specifications</h3>
          {renderTableField(sr.specs_table)}
        </section>
      )}

      {sr.requirements_table != null && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Requirements</h3>
          {renderTableField(sr.requirements_table)}
        </section>
      )}

      {!!sr.important_parameters?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Important Parameters</h3>
          <SimpleTable rows={sr.important_parameters} />
        </section>
      )}

      {!!sr.set_files?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Set Files</h3>
          <div className="space-y-6">
            {sr.set_files.map((sf: SetFile, i: number) => (
              <div key={i} className="rounded-xl border bg-card p-4">
                <p className="font-medium mb-2">{sf.name}</p>
                {sf.purpose && (
                  <p className="text-sm text-muted-foreground mb-2">{sf.purpose}</p>
                )}
                {sf.body_md ? (
                  <MarkdownBlock md={sf.body_md} />
                ) : (
                  <>
                    {sf.differences && (
                      <p className="text-sm mt-2">
                        <span className="font-medium">Differences: </span>
                        <span className="text-muted-foreground">{sf.differences}</span>
                      </p>
                    )}
                    {sf.limitations && (
                      <p className="text-sm mt-1">
                        <span className="font-medium">Limitations: </span>
                        <span className="text-muted-foreground">{sf.limitations}</span>
                      </p>
                    )}
                  </>
                )}
                {!!sf.risk_params?.length && (
                  <div className="mt-2">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Risk params:</p>
                    <div className="flex flex-wrap gap-1">
                      {sf.risk_params.map((rp, j) => (
                        <span key={j} className="text-xs bg-muted px-2 py-0.5 rounded-full">
                          {rp}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {sr.set_comparison_table != null && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Set File Comparison</h3>
          {renderTableField(sr.set_comparison_table)}
        </section>
      )}

      {!!sr.load_set_steps?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">How to Load a Set File</h3>
          <div className="space-y-4">
            {sr.load_set_steps.map((step, i) => {
              if (typeof step === "string") {
                return (
                  <div key={i} className="flex gap-3 text-sm">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-muted-foreground pt-0.5">{step}</span>
                  </div>
                );
              }
              const s = step as Record<string, unknown>;
              // {platform, steps} from generated content
              if (s["platform"] && s["steps"]) {
                return (
                  <div key={i} className="rounded-xl border bg-card p-4">
                    <p className="font-semibold text-sm mb-3">{String(s["platform"])}</p>
                    <MarkdownBlock md={String(s["steps"])} />
                  </div>
                );
              }
              // Legacy {step, text} objects
              const text = (s["step"] ?? s["text"] ?? "") as string;
              return (
                <div key={i} className="flex gap-3 text-sm">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="text-muted-foreground pt-0.5">{text}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {sr.customization_guidance != null && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Customization Guidance</h3>
          {typeof sr.customization_guidance === "string" ? (
            <MarkdownBlock md={sr.customization_guidance} />
          ) : (
            <BulletList items={sr.customization_guidance} />
          )}
        </section>
      )}

      {sr.customization_cautions && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Cautions</h3>
          <MarkdownBlock md={sr.customization_cautions} />
        </section>
      )}

      {sr.config_strengths_limitations && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Strengths &amp; Limitations</h3>
          <MarkdownBlock md={sr.config_strengths_limitations} />
        </section>
      )}

      {sr.who_should_use != null && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Who Should Use This</h3>
          {typeof sr.who_should_use === "string" ? (
            <MarkdownBlock md={sr.who_should_use} />
          ) : (
            <BulletList items={sr.who_should_use} />
          )}
        </section>
      )}

      {!!sr.detailed_parameter_analysis?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Parameter Analysis</h3>
          <div className="space-y-6">
            {sr.detailed_parameter_analysis.map((g, i) => (
              <div key={i}>
                {g.group && (
                  <h4 className="font-medium text-sm text-foreground mb-2">{g.group}</h4>
                )}
                {g.table && <MarkdownBlock md={g.table} />}
              </div>
            ))}
          </div>
        </section>
      )}

      {sr.final_verdict && (
        <section className="rounded-xl border bg-card p-5">
          <h3 className="font-semibold text-foreground mb-2">Final Verdict</h3>
          <MarkdownBlock md={sr.final_verdict} />
        </section>
      )}

      {sr.risk_disclaimer && (
        <div className="text-xs text-muted-foreground border-t pt-4">
          <MarkdownBlock md={sr.risk_disclaimer} />
        </div>
      )}

      {!!sr.faqs?.length && <FaqList faqs={sr.faqs} />}

      {!!sr.images?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Set File Images</h3>
          <ImageGallery images={sr.images} />
        </section>
      )}
    </div>
  );
}

/** Its place in the live ranking, or a plain link when the ranking did not load. */
function LiveRank({ url, live }: { url: string | null | undefined; live: SignalRow | null }) {
  if (!live) return <LiveSignalLink url={url} />;
  return (
    <Link
      to="/live-signal-ea/$slug"
      params={{ slug: live.product.slug }}
      data-testid="live-signal-link"
      className={`mt-7 flex max-w-[480px] items-stretch overflow-hidden rounded-xl bg-background transition-colors hover:text-primary ${focusRing}`}
    >
      <span className="grid min-w-[78px] shrink-0 place-items-center bg-mint px-3 font-display text-[50px] font-bold leading-none text-mint-foreground">
        {live.rank}
      </span>
      <span className="px-4 py-3.5">
        <span className="block font-semibold">Number {live.rank} in the live ranking</span>
        <span className="text-[15px] text-muted-foreground underline underline-offset-4">
          {live.score != null && `Score ${Math.round(live.score)} out of 100. `}See the full result
        </span>
      </span>
    </Link>
  );
}

function HalfBar({
  value,
  label,
  max,
  left,
}: {
  value: number | null;
  label: string;
  max: number;
  left?: boolean;
}) {
  const pad = left ? "pr-[clamp(8px,2.2vw,32px)]" : "pl-[clamp(8px,2.2vw,32px)]";
  return (
    <div className={`flex min-w-0 flex-col ${left ? "items-end text-right" : "items-start"}`}>
      <p
        className={`font-display text-[clamp(3rem,10vw,9rem)] font-semibold leading-[0.86] tracking-[-0.055em] ${pad}`}
      >
        {shortPct(value)}
      </p>
      <p className={`mt-3 font-medium ${pad}`}>{label}</p>
      {/* mt-auto: a label that wraps must not push one bar lower than the other. */}
      <div aria-hidden="true" className="mt-auto h-4" />
      <div
        style={{ width: `${(Math.max(0, value ?? 0) / max) * 100}%` }}
        className={`h-[clamp(3rem,6.4vw,5.5rem)] ${left ? "rounded-l-[10px] bg-loss" : "rounded-r-[10px] bg-primary"}`}
      />
    </div>
  );
}

function LiveNumbers({ live }: { live: SignalRow }) {
  if (live.max_drawdown_pct == null && live.monthly_gain_pct == null) return null;
  const max = barScale([live]);
  const stats = [
    ["Trades", live.trades?.toLocaleString("en-US")],
    ["Profit factor", live.profit_factor],
    ["Win rate", live.win_rate_pct == null ? null : shortPct(live.win_rate_pct)],
    ["Weeks live", live.weeks == null ? null : Math.round(live.weeks)],
  ].filter(([, v]) => v != null);
  return (
    <section className={`${wrapCls} ${sectionCls}`} data-testid="product-live-numbers">
      <h2 className={h2Cls}>What it made, and what it risked</h2>
      <p className={`mt-3 max-w-[38em] ${leadCls}`}>
        Measured on its public live signal. Both bars use the same scale.
      </p>
      <div className="mt-[clamp(1.9rem,4vw,3.5rem)] grid grid-cols-2 gap-1.5">
        <HalfBar left value={live.max_drawdown_pct} label="Largest drop" max={max} />
        <HalfBar value={live.monthly_gain_pct} label="Average gain per month" max={max} />
      </div>
      <dl className="mt-9 grid grid-cols-2 gap-x-8 gap-y-5 md:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[15px] text-muted-foreground">{k}</dt>
            <dd className="font-display text-[32px] font-semibold leading-tight tracking-[-0.02em]">
              {v}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-sm text-muted-foreground">
        Source: MQL5 signal data{live.stats_updated_at && `, ${shortDate(live.stats_updated_at)}`}.
        The figures come from a public signal, not from a Top10EA test account. Past performance
        does not guarantee future results.
      </p>
    </section>
  );
}

// ─── Main page component ──────────────────────────────────────────────────────

function ProductPage() {
  const p = Route.useLoaderData();
  const tool = toHomeTool(p);
  // Root preloads this list for the nav, so it is normally already cached.
  const { data: eaCats } = useQuery(eaCategoriesQuery());
  const catName = (slug: string | null) => eaCats?.find((c) => c.slug === slug)?.name;
  // Child categories are platform splits ("Meta Trader 5" under "Forex EA"), so show the parent's name, once.
  const catNames = [
    ...new Set(
      (p.ea_categories ?? []).flatMap((slug) => {
        const c = eaCats?.find((x) => x.slug === slug);
        return (c?.parent_slug ? catName(c.parent_slug) : c?.name) ?? [];
      }),
    ),
  ];
  const buyClick = () => trackBuyClick(p.slug, "product_page");
  // "Name EA Review: What it does" reads as a title and a subtitle.
  const h1 = pickH1(p.meta_title, `${p.name} ${p.version}`) ?? p.name;
  const [title, ...sub] = h1.split(/: +/);
  const sr = p.set_review_data;
  const needs = knownFacts(sr?.requirements_table);
  const facts = [
    tool.line,
    p.version && `version ${p.version.replace(/^v/i, "")}`,
    ...catNames,
  ].filter(Boolean);

  return (
    <div>
      <section className="bg-hero">
        <div
          className={`${wrapCls} grid items-center gap-x-[clamp(2rem,5vw,5rem)] gap-y-8 pb-[clamp(2.5rem,4.6vw,4.25rem)] pt-[clamp(1.5rem,2.6vw,2.4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]`}
        >
          <ProductArt
            src={p.thumbnail_url}
            name={p.name}
            alt={p.name}
            className="max-w-[540px] rounded-3xl"
          />
          <div className="min-w-0">
            <Crumbs
              items={[
                { label: "Home", href: "/" },
                { label: "All Tools", href: "/tools" },
                { label: p.name },
              ]}
            />
            <h1 className={cn(h1Cls, "mt-4 text-[clamp(2.4rem,4.4vw,4rem)] leading-none")}>
              {title}
              {sub.length > 0 && (
                <>
                  <span className="sr-only">: </span>
                  <span className="mt-3.5 block text-[clamp(1.3rem,1.9vw,1.7rem)] leading-tight tracking-[-0.015em] text-muted-foreground">
                    {sub.join(": ")}
                  </span>
                </>
              )}
            </h1>
            <p className="mt-4 text-[15px] text-muted-foreground">{facts.join(", ")}</p>
            <EaSku sku={p.sku} />
            {p.rating > 0 && <p className="mt-1 text-[15px]">Rated {p.rating} out of 5</p>}
            {p.growth > 0 && !p.live && (
              <p className="mt-1 text-[15px]">
                Myfxbook gain <strong>+{p.growth}%</strong>, largest drop{" "}
                <strong>{p.drawdown}%</strong>
              </p>
            )}
            {p.short_description && (
              <p className="mt-5 max-w-[36em] text-pretty text-lg">{p.short_description}</p>
            )}
            {p.features.length > 0 && (
              <ul className="mt-5 space-y-2">
                {p.features.slice(0, 3).map((f) => (
                  <li key={f} className="flex gap-2.5">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Price tool={tool} className="text-[40px]" />
              <BuyButton
                buyUrl={tool.buyUrl}
                eaName={p.name}
                variant="large"
                className="max-w-[320px] flex-[1_1_220px]"
                onBeforeNavigate={buyClick}
              />
            </div>
            <RiskWarning className="mt-3.5 max-w-[46em]" />
            <LiveRank url={p.live_signal_url} live={p.live} />
            {p.vendor_url && (
              <a
                href={p.vendor_url}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-5 inline-flex min-h-11 items-center gap-1.5 text-[15px] ${linkCls}`}
              >
                View on vendor site <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </section>

      {p.live && <LiveNumbers live={p.live} />}

      {!!p.extended?.images?.length && (
        <section className={`${wrapCls} ${sectionCls}`}>
          <div className={splitCls}>
            <div>
              <h2 className={h2Cls}>Screenshots</h2>
              <p className={`mt-3 ${leadCls}`}>
                Results and settings, as supplied. Select a picture to open it in full size.
              </p>
            </div>
            <ImageGallery images={p.extended.images} />
          </div>
        </section>
      )}

      <MoreFeatures features={p.features} ext={p.extended} />

      {(needs.length > 0 || p.set_review_slug) && (
        <section className={`${wrapCls} ${sectionCls}`}>
          <div className={splitCls}>
            <div>
              <h2 className={h2Cls}>
                {needs.length > 0 ? "What you need to run it" : "Know the settings first"}
              </h2>
              <p className={`mt-3 ${leadCls}`}>
                {needs.length > 0
                  ? "These values come from our settings review."
                  : "Our settings review explains the inputs and how to load them."}
              </p>
              {p.set_review_slug && (
                <Link
                  to="/setting-reviews/$slug"
                  params={{ slug: p.set_review_slug }}
                  search={{ preview_token: undefined }}
                  className={`mt-6 ${btnSoft}`}
                >
                  Read the settings guide
                </Link>
              )}
            </div>
            {needs.length > 0 && <FactTable rows={needs} />}
          </div>
        </section>
      )}

      <DescriptionTab ext={p.extended} description={p.description} />

      {sr && !p.set_review_slug && (
        <section className={`${wrapCls} ${sectionCls}`}>
          <h2 className={`mb-8 ${h2Cls}`}>Settings review</h2>
          <SetReview sr={sr} />
        </section>
      )}

      {p.related.length > 0 && (
        <section className={`${wrapCls} ${sectionCls}`}>
          <h2 className={h2Cls}>Compare it with</h2>
          <RiskWarning className="mt-4" />
          <ul className="mt-8 grid gap-x-12 gap-y-9 lg:grid-cols-2">
            {p.related.map((r) => (
              <ProductRow key={r.tool.slug} tool={r.tool} note={r.note} />
            ))}
          </ul>
        </section>
      )}

      <div className={endCls} />
      {tool.buyUrl ? (
        <ClosingBand
          title={p.name}
          note={<RiskWarning className="mt-4 max-w-[46em] text-mint-foreground" />}
        >
          <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
            <p className="font-display text-4xl font-semibold leading-none">
              {money(p.sale_price)}{" "}
              {p.price > p.sale_price && (
                <s className="font-sans text-base font-normal">{money(p.price)}</s>
              )}
            </p>
            <BuyButton
              buyUrl={tool.buyUrl}
              eaName={p.name}
              variant="onMint"
              className="min-w-[180px]"
              onBeforeNavigate={buyClick}
            />
          </div>
        </ClosingBand>
      ) : (
        <ClosingBand title="Compare every tool">
          <Link to="/tools" className={mintButton}>
            See all tools
          </Link>
        </ClosingBand>
      )}
      <BuyButtonSticky buyUrl={tool.buyUrl} eaName={p.name} onBeforeNavigate={buyClick} />
    </div>
  );
}
