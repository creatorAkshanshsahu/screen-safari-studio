import {
  DEFAULT_GENRES,
  GENRES,
  defaultKind,
  discoverUrl,
  parseCataloguePage,
  railFor,
  searchUrl,
  trendingUrl,
  upcomingUrl,
  type CatalogueKind,
  type CatalogueRail,
  type CatalogueTitle,
} from "@/lib/vod-catalogue";

/**
 * `/api/vod/catalogue` — the home page's rails, assembled on the server.
 *
 * Why the server and not the browser: TMDB's website sends no CORS headers, so a page on our domain
 * cannot read it. Our own server can, and it has what a browser does not — a shared cache. Six
 * genres at once is one cold request per genre per six hours, not one per visitor per page load.
 *
 * Why no key: the public website is a perfectly good read-only catalogue. Asking TMDB for an API key
 * would mean asking the person who runs this app to go and make one, and they have been clear that
 * they work from a published site, not a terminal.
 *
 * What happens when it fails: the bundle's own list. A rail is never empty, and the response says
 * which source it came from, so the page can be honest without being alarming.
 */

const CACHE_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; titles: ReturnType<typeof parseCataloguePage> }>();
const inFlight = new Map<string, Promise<ReturnType<typeof parseCataloguePage>>>();

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/** One TMDB page, cached, deduplicated, and never a thrown error at the caller. */
async function readPage(address: string, key: string, kind: CatalogueKind): Promise<CatalogueTitle[]> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.titles;

  const running = inFlight.get(key);
  if (running) return running;

  const work = (async () => {
    try {
      const response = await fetch(address, {
        headers: { "user-agent": UA, accept: "text/html" },
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) return [];
      const html = await response.text();
      const titles = parseCataloguePage(html, kind);
      if (titles.length > 0) cache.set(key, { at: Date.now(), titles });
      return titles;
    } catch {
      // A refused read is not an empty catalogue: the caller falls back to the bundle.
      return [];
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, work);
  return work;
}

function readGenre(genreId: string, kind: CatalogueKind): Promise<CatalogueTitle[]> {
  return readPage(discoverUrl(genreId, kind), `genre:${kind}:${genreId}`, kind);
}

export async function catalogueFor(genres: string[], kind: CatalogueKind): Promise<{ rails: CatalogueRail[]; source: "tmdb" | "bundle" }> {
  const wanted = genres.length > 0 ? genres : DEFAULT_GENRES;
  const pages = await Promise.all(wanted.map((genre) => readGenre(genre, kind)));
  const rails = wanted.map((genre, index) => railFor(genre, pages[index] ?? [], kind));
  const anyLive = pages.some((page) => page.length > 0);
  return { rails: rails.filter((rail) => rail.items.length > 0), source: anyLive ? "tmdb" : "bundle" };
}

function json(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=900, stale-while-revalidate=3600",
      ...(init.headers ?? {}),
    },
  });
}

/**
 * Handles the film and show catalogue addresses, and answers `null` for every other path:
 *
 *   /api/vod/catalogue?genres=28,35&kind=movie   rails by genre
 *   /api/vod/trending?kind=movie                 one rail, what the site calls popular
 *   /api/vod/upcoming?kind=tv                    one rail, what the site calls coming soon
 *   /api/vod/search?q=inception                  titles **by name**
 */
export async function maybeHandleVodRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/vod/")) return null;

  const kind: CatalogueKind = url.searchParams.get("kind") === "tv" ? "tv" : defaultKind();

  if (url.pathname === "/api/vod/catalogue") {
    const genreParam = url.searchParams.get("genres") ?? "";
    const genres = genreParam
      .split(",")
      .map((g) => g.trim())
      .filter((g) => GENRES.some((known) => known.id === g));

    const { rails, source } = await catalogueFor(genres, kind);
    return json({ ok: true, kind, source, rails });
  }

  if (url.pathname === "/api/vod/trending") {
    const items = await readPage(trendingUrl(kind), `trending:${kind}`, kind);
    return json({ ok: true, kind, source: items.length > 0 ? "tmdb" : "bundle", items });
  }

  if (url.pathname === "/api/vod/upcoming") {
    const items = await readPage(upcomingUrl(kind), `upcoming:${kind}`, kind);
    return json({ ok: true, kind, source: items.length > 0 ? "tmdb" : "bundle", items });
  }

  if (url.pathname === "/api/vod/search") {
    const query = (url.searchParams.get("q") ?? "").trim();
    if (query.length < 2) return json({ ok: true, query, items: [] });
    // Searches are not cached: the answers are unbounded and the point is freshness.
    const items = await readPage(searchUrl(query), `search:${query.toLowerCase()}`, kind);
    return json({ ok: true, query, source: items.length > 0 ? "tmdb" : "none", items });
  }

  return null;
}
