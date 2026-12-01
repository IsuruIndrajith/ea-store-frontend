import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Star, ExternalLink } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { productQuery, productsQuery, discount, money, imgUrl } from "@/lib/api";
import type { ProductExtended, ProductImage, SetReviewData, ProductFaq, SetFile } from "@/lib/api";
import { ProductArt, ProductCard } from "@/components/ProductCard";
import { RiskWarning } from "@/components/RiskWarning";
import { BuyButton } from "@/components/BuyButton";
import { BuyButtonSticky } from "@/components/BuyButtonSticky";
import { trackBuyClick } from "@/lib/trackBuyClick";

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
    await context.queryClient.ensureQueryData(productsQuery());
    return p;
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `${loaderData.meta_title ?? loaderData.name + " " + loaderData.version} — Top10EA`
          : "Product — Top10EA",
      },
      {
        name: "description",
        content: loaderData?.meta_description ?? loaderData?.description?.slice(0, 155) ?? "",
      },
      {
        property: "og:title",
        content: loaderData ? `${loaderData.name} — Top10EA` : "Product — Top10EA",
      },
      {
        property: "og:description",
        content: loaderData?.meta_description ?? loaderData?.description?.slice(0, 155) ?? "",
      },
      { property: "og:type", content: "product" },
    ],
    scripts:
      loaderData?.buy_url && loaderData.sale_price > 0
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "SoftwareApplication",
                name: loaderData.name,
                offers: {
                  "@type": "Offer",
                  url: loaderData.buy_url,
                  price: loaderData.sale_price.toFixed(2),
                  priceCurrency: "USD",
                  availability: "https://schema.org/InStock",
                },
              }),
            },
          ]
        : [],
  }),
  component: ProductPage,
  notFoundComponent: () => (
    <div className="py-24 text-center">
      Product not found.{" "}
      <Link to="/tools" className="text-primary">
        Back to shop
      </Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="py-24 text-center">
      {error instanceof Error ? error.message : String(error)}
    </div>
  ),
});

const tabs = ["Description", "Features", "Set Review", "Install Guide"] as const;
type Tab = (typeof tabs)[number];

// ─── Sub-components ──────────────────────────────────────────────────────────

function FaqList({ faqs }: { faqs: ProductFaq[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!faqs.length) return null;
  return (
    <div className="mt-6 space-y-2">
      <h3 className="font-semibold text-foreground mb-3">Frequently Asked Questions</h3>
      {faqs.map((faq, i) => (
        <div key={i} className="border rounded-lg overflow-hidden">
          <button
            className="w-full text-left px-4 py-3 font-medium text-sm flex justify-between items-center hover:bg-muted/50"
            onClick={() => setOpen(open === i ? null : i)}
          >
            {faq.question}
            <span className="ml-2 text-muted-foreground">{open === i ? "−" : "+"}</span>
          </button>
          {open === i && (
            <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed border-t pt-3">
              {faq.answer}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function TextBlock({ value }: { value: unknown }) {
  if (!value) return null;
  if (typeof value === "string") return <p className="leading-relaxed">{value}</p>;
  if (typeof value === "object" && value !== null) {
    const v = value as Record<string, unknown>;
    const text = (v["title"] ?? v["text"] ?? v["step"] ?? "") as string;
    return <p className="leading-relaxed">{text}</p>;
  }
  return null;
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
          <li key={i} className="flex gap-2 text-sm">
            <Check className="h-4 w-4 text-gain mt-0.5 flex-shrink-0" />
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

function ImageGallery({ images }: { images: ProductImage[] }) {
  const [active, setActive] = useState(0);
  if (!images.length) return null;
  const main = images[active];
  if (!main) return null;
  return (
    <div className="mt-10 space-y-3">
      <div className="overflow-hidden rounded-xl border bg-card">
        <img
          src={imgUrl(main.url)}
          alt={main.alt_text ?? main.caption ?? "Product image"}
          className="w-full object-cover max-h-[480px]"
        />
        {main.caption && (
          <p className="px-4 py-2 text-xs text-muted-foreground border-t">{main.caption}</p>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`flex-shrink-0 h-16 w-16 overflow-hidden rounded-lg border-2 transition-colors ${
                i === active ? "border-primary" : "border-transparent"
              }`}
            >
              <img
                src={imgUrl(img.url)}
                alt={img.alt_text ?? `Thumbnail ${i + 1}`}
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

function MarkdownBlock({ md, className }: { md: string; className?: string }) {
  if (!md?.trim()) return null;
  return (
    <div className={`prose-ea space-y-3 ${className ?? ""}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h2: ({ children }) => (
            <h3 className="text-xl font-bold text-foreground mt-8 mb-3">{children}</h3>
          ),
          h3: ({ children }) => (
            <h4 className="text-lg font-semibold text-foreground mt-6 mb-2">{children}</h4>
          ),
          h4: ({ children }) => (
            <h5 className="text-base font-semibold text-foreground mt-4 mb-1">{children}</h5>
          ),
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
          img: ({ src, alt }) => (
            <figure className="my-4">
              <img
                src={imgUrl(src)}
                alt={alt ?? ""}
                className="w-full rounded-xl border object-cover max-h-[480px]"
              />
              {alt && (
                <figcaption className="mt-1.5 text-center text-xs text-muted-foreground">
                  {alt}
                </figcaption>
              )}
            </figure>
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

function DescriptionTab({ ext, description }: { ext?: ProductExtended | undefined; description: string }) {
  // AI-generated markdown description takes priority
  if (ext?.description_md) {
    return (
      <div className="max-w-4xl mx-auto space-y-8">
        <section>
          <MarkdownBlock md={ext.description_md} />
        </section>
        {!!ext.faqs?.length && <FaqList faqs={ext.faqs} />}
        {ext.telegram_support_line && (
          <section className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
            {ext.telegram_support_line}
          </section>
        )}
      </div>
    );
  }

  // Legacy manually-filled structure
  if (!ext?.intro && !ext?.key_features && !ext?.why_buy_this) {
    return <p className="max-w-4xl mx-auto text-base leading-7 text-foreground/90">{description}</p>;
  }
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {ext.intro && (
        <section>
          <p className="text-base leading-7 text-foreground/90">{ext.intro}</p>
        </section>
      )}
      {ext.first_hand_test_results && (
        <section>
          <h3 className="text-xl font-bold text-foreground mb-3">First-Hand Test Results</h3>
          <p className="text-base leading-7 text-foreground/90">{ext.first_hand_test_results}</p>
        </section>
      )}
      {!!ext.key_features?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Key Features</h3>
          <BulletList items={ext.key_features} />
        </section>
      )}
      {!!ext.why_buy_this?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Why Buy This EA?</h3>
          <BulletList items={ext.why_buy_this} />
        </section>
      )}
      {ext.honest_limitation && (
        <section>
          <h3 className="font-semibold text-foreground mb-2">Honest Limitations</h3>
          <p className="leading-relaxed text-muted-foreground">{ext.honest_limitation}</p>
        </section>
      )}
      {ext.why_different && (
        <section>
          <h3 className="font-semibold text-foreground mb-2">What Makes It Different</h3>
          <p className="leading-relaxed text-muted-foreground">{ext.why_different}</p>
        </section>
      )}
      {!!ext.strategy_logic?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Strategy Logic</h3>
          <BulletList items={ext.strategy_logic} />
        </section>
      )}
      {!!ext.risk_controls?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Risk Controls</h3>
          <BulletList items={ext.risk_controls} />
        </section>
      )}
      {ext.is_it_worth_it && (
        <section className="rounded-xl border bg-card p-5">
          <h3 className="font-semibold text-foreground mb-2">Is It Worth It?</h3>
          <p className="leading-relaxed text-muted-foreground">{ext.is_it_worth_it}</p>
        </section>
      )}
      {ext.risk_disclaimer_line && (
        <p className="text-xs text-muted-foreground border-t pt-4">{ext.risk_disclaimer_line}</p>
      )}
      {!!ext.faqs?.length && <FaqList faqs={ext.faqs} />}
    </div>
  );
}

function FeaturesTab({ features, ext }: { features: string[]; ext?: ProductExtended | undefined }) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <ul className="space-y-3">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5 text-base text-foreground/90">
            <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            {f}
          </li>
        ))}
      </ul>
      {!!ext?.optimized_settings_table?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Optimized Settings</h3>
          <SimpleTable rows={ext.optimized_settings_table as Record<string, unknown>[]} />
        </section>
      )}
    </div>
  );
}

function SetReviewTab({ sr, vendorUrl, productSlug, setReviewSlug }: { sr?: SetReviewData | undefined; vendorUrl?: string | undefined; productSlug?: string; setReviewSlug?: string }) {
  // Prefer the explicit published slug from the product API, fall back to the slug embedded in set_review_data
  const reviewSlug = setReviewSlug ?? sr?.recommended_slug ?? null;

  if (!sr) {
    return (
      <p className="text-muted-foreground">
        Set file review not yet published for this EA.{" "}
        {vendorUrl && (
          <a
            href={vendorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary inline-flex items-center gap-1"
          >
            View vendor page <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </p>
    );
  }

  const renderTableField = (value: string | Record<string, unknown>[] | undefined) => {
    if (!value) return null;
    return typeof value === "string"
      ? <MarkdownBlock md={value} />
      : <SimpleTable rows={value} />;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {reviewSlug && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-foreground/80">
            The full setting review has detailed configuration guides, set file breakdowns and FAQs.
          </p>
          <Link
            to="/setting-reviews/$slug"
            params={{ slug: reviewSlug }}
            search={{}}
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Full Setting Review <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      )}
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

function InstallGuideTab({ ext }: { ext?: ProductExtended | undefined }) {
  if (!ext?.install_steps?.length) {
    return (
      <p className="text-muted-foreground">
        Installation guide will appear here once the product page is published.
      </p>
    );
  }
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {!!ext.install_steps?.length && (
        <section>
          <h3 className="font-semibold text-foreground mb-3">Installation Steps</h3>
          <ol className="space-y-3">
            {ext.install_steps.map((step, i) => {
              const text =
                typeof step === "string"
                  ? step
                  : ((step as Record<string, unknown>)?.["step"] ??
                    (step as Record<string, unknown>)?.["text"] ??
                    "") as string;
              return (
                <li key={i} className="flex gap-3 text-base">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 text-foreground/90 leading-7">{text}</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}
      {ext.telegram_support_line && (
        <section className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
          {ext.telegram_support_line}
        </section>
      )}
    </div>
  );
}

// ─── Main page component ──────────────────────────────────────────────────────

function ProductPage() {
  const p = Route.useLoaderData();
  const { data: all } = useSuspenseQuery(productsQuery());
  const [tab, setTab] = useState<Tab>("Description");

  function handleBuyClick() {
    trackBuyClick(p.slug, "product_page");
  }
  const related = all
    .filter((x) => x.id !== p.id && x.categories.some((c) => p.categories.includes(c)))
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="grid gap-10 lg:grid-cols-2">
        <ProductArt p={p} large />
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground">
              -{discount(p)}%
            </span>
            <span className="rounded-full border px-3 py-1 text-xs">{p.platform}</span>
            <span className="rounded-full border px-3 py-1 text-xs">{p.market}</span>
          </div>
          <h1 className="mt-4 text-4xl font-bold">
            {p.name} {p.version}
          </h1>
          <div className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
            <Star className="h-4 w-4 fill-primary text-primary" /> {p.rating} · {p.reviews} reviews
          </div>
          <div className="mt-6 flex items-end gap-3">
            <span className="text-4xl font-bold text-primary">{money(p.sale_price)}</span>
            <span className="pb-1 text-lg text-muted-foreground line-through">
              {money(p.price)}
            </span>
          </div>
          {p.growth > 0 && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                ["Growth", `+${p.growth}%`],
                ["Max DD", `${p.drawdown}%`],
                ["Platform", p.platform],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border bg-card p-3">
                  <p className="text-xs text-muted-foreground">{k}</p>
                  <p className={`font-bold ${k === "Growth" ? "text-gain" : ""}`}>{v}</p>
                </div>
              ))}
            </div>
          )}
          <BuyButton
            buyUrl={p.buy_url ?? null}
            eaName={p.name}
            variant="primary"
            className="mt-8"
            onBeforeNavigate={handleBuyClick}
          />
          <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
            {p.features.slice(0, 3).map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="h-4 w-4 text-gain" />
                {f}
              </li>
            ))}
          </ul>
          {p.vendor_url && (
            <a
              href={p.vendor_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
            >
              View on vendor site <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {p.short_description && (
            <p className="mt-5 text-sm leading-6 text-foreground/75 border-t border-border/40 pt-5">
              {p.short_description}
            </p>
          )}
        </div>
      </div>

      {!!p.extended?.images?.length && (
        <ImageGallery images={p.extended.images} />
      )}

      <div className="mt-16">
        <div className="flex gap-2 border-b overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium ${
                tab === t
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="py-10">
          {tab === "Description" && (
            <DescriptionTab ext={p.extended} description={p.description} />
          )}
          {tab === "Features" && <FeaturesTab features={p.features} ext={p.extended} />}
          {tab === "Set Review" && (
            <SetReviewTab sr={p.set_review_data} vendorUrl={p.vendor_url} productSlug={p.slug} setReviewSlug={p.set_review_slug} />
          )}
          {tab === "Install Guide" && <InstallGuideTab ext={p.extended} />}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-6 text-2xl font-bold">Related products</h2>
          <RiskWarning className="mb-4" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <ProductCard key={r.id} p={r} />
            ))}
          </div>
        </section>
      )}
      <BuyButtonSticky buyUrl={p.buy_url ?? null} eaName={p.name} onBeforeNavigate={handleBuyClick} />
    </div>
  );
}
