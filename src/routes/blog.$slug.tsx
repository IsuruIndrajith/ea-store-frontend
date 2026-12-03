import { createFileRoute } from "@tanstack/react-router";

// /blog/{slug} moved to /setting-reviews/{slug}: real server-side 301, query kept.
const redirect = ({ request, params }: { request: Request; params: { slug: string } }) =>
  new Response(null, {
    status: 301,
    headers: { Location: `/setting-reviews/${encodeURIComponent(params.slug)}${new URL(request.url).search}` },
  });

export const Route = createFileRoute("/blog/$slug")({
  server: { handlers: { GET: redirect, HEAD: redirect } },
});
