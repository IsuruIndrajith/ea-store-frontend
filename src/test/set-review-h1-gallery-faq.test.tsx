import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { pickH1 } from "@/lib/seo";
import { Route, SetImageGallery, mergeSetImages } from "@/routes/setting-reviews.$slug";

describe("pickH1", () => {
  it("uses trimmed meta_title", () => expect(pickH1("  SEO Title  ", "Name 1.0")).toBe("SEO Title"));
  it.each([null, undefined, "", "   "])("falls back for %j", (v) => expect(pickH1(v, "Name 1.0")).toBe("Name 1.0"));
});

describe("set image gallery", () => {
  it("editor first, then set_file hub images, deduped by url", () => {
    const out = mergeSetImages({
      editor_images: [{ url: "/e1" }, { url: "/dup" }],
      images: [{ url: "/dup", section: "set_file" }, { url: "/h1", section: "set_file" }],
    });
    expect(out.map((i) => i.url)).toEqual(["/e1", "/dup", "/h1"]);
  });
  it("excludes non-set_file and section-less hub images", () => {
    const out = mergeSetImages({
      editor_images: [{ url: "/e1" }],
      images: [
        { url: "/ov", section: "overview" },
        { url: "/in", section: "input" },
        { url: "/none" },
        { url: "/sf", section: "set_file" },
      ],
    });
    expect(out.map((i) => i.url)).toEqual(["/e1", "/sf"]);
  });
  it("is empty when only excluded images exist", () => {
    const out = mergeSetImages({ images: [{ url: "/ov", section: "overview" }, { url: "/none" }] });
    expect(out).toEqual([]);
    expect(renderToStaticMarkup(<SetImageGallery images={out} title="t" />)).toBe("");
  });
  it("renders nothing when empty", () => expect(renderToStaticMarkup(<SetImageGallery images={[]} title="t" />)).toBe(""));
  it("uncropped, linked, lazy, alt kept with fallback", () => {
    const html = renderToStaticMarkup(
      <SetImageGallery images={[{ url: "https://x/a.png", alt_text: "Alt A" }, { url: "https://x/b.png" }]} title="T" />,
    );
    expect(html).toContain('href="https://x/a.png" target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('alt="Alt A"');
    expect(html).toContain('alt="T set file screenshot"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain("w-full h-auto object-contain");
    expect(html).not.toMatch(/object-cover|max-h-|height/);
  });
});

describe("set review FAQPage JSON-LD", () => {
  const head = (faqs?: { question: string; answer: string }[]) =>
    (Route.options.head as (a: unknown) => { scripts?: { children: string }[] })({
      loaderData: { slug: "s", h1: "H", meta_title: "M", content: { faqs } },
      match: { search: {} },
    });
  const faqScripts = (h: ReturnType<typeof head>) => (h.scripts ?? []).filter((s) => s.children.includes('"FAQPage"'));

  it("none when faqs empty or missing", () => {
    expect(faqScripts(head([]))).toHaveLength(0);
    expect(faqScripts(head(undefined))).toHaveLength(0);
  });
  it("one script, Question count = faqs, `<` escaped", () => {
    const s = faqScripts(head([{ question: "Q1", answer: "</script><b>x" }, { question: "Q2", answer: "a" }]));
    expect(s).toHaveLength(1);
    const json = s[0]?.children ?? "";
    expect(json).not.toContain("<");
    expect(JSON.parse(json).mainEntity).toHaveLength(2);
    expect(JSON.parse(json).mainEntity[0].acceptedAnswer.text).toBe("</script><b>x");
  });
});
