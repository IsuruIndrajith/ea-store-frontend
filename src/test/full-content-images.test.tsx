import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ImageGallery, MarkdownBlock } from "@/routes/product.$slug";
import { MD } from "@/routes/setting-reviews.$slug";

const URL = "https://cdn.test/a.png";
const check = (html: string) => {
  const img = html.match(/<img[^>]*>/)![0];
  expect(img).not.toMatch(/object-cover|max-h/);
  expect(img).toMatch(/object-contain/);
  expect(html).toMatch(/<a [^>]*href="https:\/\/cdn\.test\/a\.png"[^>]*target="_blank"[^>]*><img/);
};

describe("full content images", () => {
  it("product markdown img", () => check(renderToStaticMarkup(<MarkdownBlock md={`![x](${URL})`} />)));
  it("set-review markdown img", () => check(renderToStaticMarkup(<MD md={`![x](${URL})`} />)));
  it("gallery main image", () =>
    check(renderToStaticMarkup(<ImageGallery images={[{ url: URL, alt_text: "x" } as never]} />)));
});
