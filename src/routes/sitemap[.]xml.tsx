import { createFileRoute } from "@tanstack/react-router";
import { sitemapResponse } from "@/lib/sitemap";

// Built from GET /api/sitemap (published + indexable only; the API owns that rule).
export const Route = createFileRoute("/sitemap.xml")({
  server: { handlers: { GET: () => sitemapResponse() } },
});
