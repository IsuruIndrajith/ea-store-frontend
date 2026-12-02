import { createFileRoute } from "@tanstack/react-router";

// /shop moved to /tools: real server-side 301 that keeps the query string byte for byte.
const redirect = ({ request }: { request: Request }) =>
  new Response(null, { status: 301, headers: { Location: `/tools${new URL(request.url).search}` } });

export const Route = createFileRoute("/shop")({
  server: { handlers: { GET: redirect, HEAD: redirect } },
});
