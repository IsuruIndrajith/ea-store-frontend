import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FaqList } from "@/components/PageParts";
import { DescriptionTab, MarkdownBlock, stripFaqSection } from "@/routes/product.$slug";
import { faqLd, ldScript } from "@/lib/seo";
import { Route } from "@/routes/product.$slug";
import { MD } from "@/routes/setting-reviews.$slug";

const faqs = [
  { question: "Is it safe?", answer: "Use </script><b>x</b> carefully." },
  { question: "Which pairs?", answer: "EURUSD." },
];
const count = (s: string, sub: string) => s.split(sub).length - 1;
const md = "## Overview\ntext\n### Detail\nmore\n## Frequently Asked Questions\nQ1 old\n## Risk\nrisk text\n";

describe("heading levels", () => {
  it("keepLevels maps ## -> h2, ### -> h3, #### -> h4", () => {
    const html = renderToStaticMarkup(<MarkdownBlock md={"## A\n### B\n#### C"} keepLevels />);
    expect(html).toMatch(/<h2[^>]*>A<\/h2>/);
    expect(html).toMatch(/<h3[^>]*>B<\/h3>/);
    expect(html).toMatch(/<h4[^>]*>C<\/h4>/);
  });
  it("default still demotes (SetReviewTab behaviour)", () => {
    const html = renderToStaticMarkup(<MarkdownBlock md={"## A\n### B"} />);
    expect(html).toMatch(/<h3[^>]*>A<\/h3>/);
    expect(html).toMatch(/<h4[^>]*>B<\/h4>/);
  });
  it("legacy layout has h2 sections, no h3", () => {
    const html = renderToStaticMarkup(
      <DescriptionTab description="" ext={{ intro: "i", key_features: ["a"], faqs } as never} />,
    );
    expect(html).toContain("<h2");
    expect(html).not.toContain("<h3");
  });
});

describe("FAQ rendered once", () => {
  it("faqs set: heading and questions once, description FAQ stripped, later sections kept", () => {
    const html = renderToStaticMarkup(<DescriptionTab description="" ext={{ description_md: md, faqs } as never} />);
    expect(count(html, "Frequently Asked Questions")).toBe(1);
    expect(count(html, "Is it safe?")).toBe(1);
    expect(html).not.toContain("Q1 old");
    expect(html).toContain("risk text");
    expect(html).toMatch(/<h2[^>]*>Frequently Asked Questions<\/h2>/);
  });
  it("faqs empty: description FAQ section kept", () => {
    const html = renderToStaticMarkup(<DescriptionTab description="" ext={{ description_md: md, faqs: [] } as never} />);
    expect(html).toContain("Q1 old");
  });
  it("answers are in the DOM while collapsed, with aria-expanded", () => {
    const html = renderToStaticMarkup(<FaqList faqs={faqs} />);
    expect(html).toContain("EURUSD.");
    expect(html).toContain("hidden");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/<h3/);
  });
});

describe("links in FAQ answers", () => {
  const linked = [
    {
      question: "Q",
      answer: "See [the signal](https://www.mql5.com/en/signals/1) or https://t.me/x now.",
    },
  ];
  it("are clickable on the page and plain text in structured data", () => {
    const html = renderToStaticMarkup(<FaqList faqs={linked} />);
    expect(html).toMatch(/<a href="https:..www.mql5.com.en.signals.1" target="_blank"[^>]*>the signal</);
    expect(html).toContain('href="https://t.me/x"');
    expect(html).not.toContain("](");
    expect(JSON.stringify(faqLd(linked))).toContain("See the signal or");
    const text = (answer: string) => faqLd([{ question: "Q", answer }]).mainEntity[0]?.acceptedAnswer.text;
    expect(text('[p](https://x.org/A_(b)) and [q](https://x.org "t (u)")')).toBe("p and q");
    expect(text(null as never)).toBe("");
  });
});

describe("stripFaqSection", () => {
  it("FAQ in the middle", () => {
    expect(stripFaqSection(md)).toBe("## Overview\ntext\n### Detail\nmore\n## Risk\nrisk text\n");
  });
  it("FAQ at the end", () => {
    expect(stripFaqSection("## A\nx\n## FAQs\nq")).toBe("## A\nx\n");
    expect(stripFaqSection("## A\nx\n## faq\nq\n")).toBe("## A\nx\n");
  });
  it("### FAQ and absent are untouched", () => {
    const a = "## A\n### FAQ\nq\n";
    expect(stripFaqSection(a)).toBe(a);
    expect(stripFaqSection("## A\nx")).toBe("## A\nx");
  });
});

describe("faqLd", () => {
  it("is a FAQPage and escapes </script>", () => {
    const ld = faqLd(faqs);
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity).toHaveLength(2);
    const out = ldScript(ld).children;
    expect(out).not.toContain("<");
    expect(out).toContain("\\u003c/script\\u003e");
  });
});

describe("product route head", () => {
  const head = (extended: unknown) =>
    (Route.options.head as (a: unknown) => { scripts: { children: string }[] })({
      loaderData: { slug: "x", name: "X", version: "1", extended },
      match: { search: {} },
    });
  const faqScripts = (h: ReturnType<typeof head>) => h.scripts.filter((s) => s.children.includes('"FAQPage"')).length;
  it("emits FAQPage JSON-LD once when faqs non-empty", () => {
    expect(faqScripts(head({ faqs }))).toBe(1);
  });
  it("emits none when faqs empty or absent", () => {
    expect(faqScripts(head({ faqs: [] }))).toBe(0);
    expect(faqScripts(head(undefined))).toBe(0);
  });
});

describe("setting-review MD under an h2 wrapper", () => {
  it("## and ### render as h3, #### as h4, never h4 right after h2", () => {
    const html = renderToStaticMarkup(
      <section><h2>Wrapper</h2><MD md={"### Purpose\nx\n## Other\ny\n#### Deep\nz"} /></section>,
    );
    expect(html).toMatch(/<h3[^>]*>Purpose<\/h3>/);
    expect(html).toMatch(/<h3[^>]*>Other<\/h3>/);
    expect(html).toMatch(/<h4[^>]*>Deep<\/h4>/);
    expect(html).not.toMatch(/<\/h2>\s*<h4/);
    expect(html.indexOf("<h4")).toBeGreaterThan(html.indexOf("<h3"));
  });
});
