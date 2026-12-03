import { apiRequest } from "@/lib/api";

type Row = { from: string; to: string; status: 301 | 302 };
const TTL_MS = 300_000;
const FAIL_TTL_MS = 30_000;
let cache: { map: Map<string, Row>; until: number } | undefined;

async function load(now: number): Promise<Map<string, Row>> {
  if (cache && cache.until > now) return cache.map;
  try {
    const { data } = await apiRequest<{ data: Row[] }>("/redirects");
    cache = { map: new Map(data.map((r) => [r.from, r])), until: now + TTL_MS };
  } catch (error) {
    console.error("redirects fetch failed (failing open)", error);
    cache = { map: cache?.map ?? new Map(), until: now + FAIL_TTL_MS }; // keep stale rows if any
  }
  return cache.map;
}

export const resetRedirectCache = () => (cache = undefined);

/** Single-hop redirect for GET/HEAD; null when no row matches or the API is down. */
export async function applyRedirect(request: Request, now = Date.now()): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const { pathname, search } = new URL(request.url);
  const row = (await load(now)).get(pathname.replace(/\/+$/, "") || "/");
  if (!row || row.to === row.from) return null;
  const status = row.status === 302 ? 302 : 301;
  // Fail open: only same-site paths of printable ASCII (no "//", backslash, CR/LF, non-Latin-1).
  if (!/^\/(?![/\\])[!-~]*$/.test(row.to)) return null;
  const [p = "", q] = row.to.split(/\?(.*)/s);
  const to = (p.length > 1 ? p.replace(/\/+$/, "") : p) + (q !== undefined ? `?${q}` : "");
  try {
    return new Response(null, { status, headers: { Location: to + (search && !to.includes("?") ? search : search ? `&${search.slice(1)}` : "") } });
  } catch {
    return null;
  }
}
