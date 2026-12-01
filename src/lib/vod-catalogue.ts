/**
 * The film catalogue: what the home page shows before anybody has chosen anything.
 *
 * Two sources, in this order, because they fail in different ways:
 *
 *   1. **TMDB's own discover pages**, read by our server (no API key, no viewer credentials). One
 *      rail per genre, posters included, refreshed on the server every few hours. This is what makes
 *      the home page a catalogue rather than a fixed list.
 *   2. **A small set of titles whose ids came out of those same pages** — kept in the bundle, so the
 *      home page is never empty on a cold start, on a slow network, or on the day TMDB refuses our
 *      server. Nothing here is invented: every id and poster below was on a page this project
 *      actually fetched.
 *
 * The ids are TMDB ids, because that is the dialect the main player speaks. A card links to
 * `/watch/tmdb:<id>`, which is the address that plays.
 */

export type CatalogueKind = "movie" | "tv";

/**
 * The id as it appears in a *path*.
 *
 * A colon in a route segment gets escaped (`/watch/tmdb%3A1726`), which is ugly in a shared link and
 * confusing to read, so a path writes `tmdb-1726`. Everything in memory keeps `tmdb:1726` — one
 * canonical form, converted at the edges.
 */
export function pathId(ref: string): string {
  return ref.replace(":", "-");
}

export interface CatalogueTitle {
  /** `tmdb:<id>` — the ref this app plays. */
  id: string;
  name: string;
  year?: number;
  /** A full poster address (TMDB's image host), when one is known. */
  poster?: string;
  kind: CatalogueKind;
}

export interface CatalogueRail {
  id: string;
  label: string;
  items: CatalogueTitle[];
}

/** The genres the guide offers, by TMDB's own numbers. */
export const GENRES: Array<{ id: string; label: string }> = [
  { id: "28", label: "Action" },
  { id: "35", label: "Comedy" },
  { id: "878", label: "Sci-Fi" },
  { id: "27", label: "Horror" },
  { id: "16", label: "Animation" },
  { id: "18", label: "Drama" },
  { id: "80", label: "Crime" },
  { id: "10749", label: "Romance" },
];

export const DEFAULT_GENRES = ["28", "35", "878", "27", "16", "18"];

export function genreLabel(id: string): string {
  return GENRES.find((g) => g.id === id)?.label ?? "More";
}

function poster(path: string): string {
  return `https://media.themoviedb.org/t/p/w500${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Titles taken from pages this project fetched, so the first paint has pictures rather than
 * placeholders. The two rails are exactly the two lists the pages returned: the Action genre page,
 * and the popular page.
 */
export const SEED_RAILS: CatalogueRail[] = [
  {
    id: "28",
    label: "Action",
    items: [
      { id: "tmdb:1726", name: "Iron Man", year: 2008, poster: poster("/78lPtwv72eTNqFW9COBYI0dWDJa.jpg"), kind: "movie" },
      { id: "tmdb:801688", name: "Kalki 2898-AD", year: 2024, poster: poster("/xRKmgcRUpjDubuWdHWpnXsdytY5.jpg"), kind: "movie" },
      { id: "tmdb:1003596", name: "Avengers: Doomsday", year: 2026, poster: poster("/1zqWkLwC1zLBBBtIWzmkmWeMWnT.jpg"), kind: "movie" },
      { id: "tmdb:969681", name: "Spider-Man: Brand New Day", year: 2026, poster: poster("/bjiS5ipwxb9JFy3XRRN4OAilSeX.jpg"), kind: "movie" },
      { id: "tmdb:1300968", name: "The Hunger Games: Sunrise on the Reaping", year: 2026, poster: poster("/5ffVOGY3x3Sn3jovzvycJeizpks.jpg"), kind: "movie" },
      { id: "tmdb:1368337", name: "The Odyssey", year: 2026, poster: poster("/5rhTDKUhPYvpdQIijFIs5VoWsON.jpg"), kind: "movie" },
      { id: "tmdb:1153576", name: "Street Fighter", year: 2026, poster: poster("/dJPT2Uf12X6aFg8i5N67NTpIZ9t.jpg"), kind: "movie" },
      { id: "tmdb:1423191", name: "Resident Evil", year: 2026, poster: poster("/gAgWJhUSQWCgtKR8170nMkYlBda.jpg"), kind: "movie" },
      { id: "tmdb:1263337", name: "Heart of the Beast", year: 2026, poster: poster("/6sYemVUn79UPKz1ZsSG6kPU4RVy.jpg"), kind: "movie" },
      { id: "tmdb:1741617", name: "Hansel & Gretel's Halloween", year: 2026, poster: poster("/taNnBPN5FrJqYxsiJIqAL0KhqZ.jpg"), kind: "movie" },
    ],
  },
  {
    id: "35",
    label: "Comedy",
    items: [
      { id: "tmdb:1303331", name: "Dhamaal 4", year: 2026, poster: poster("/95sjD0dRajtU6SKD6Gq6PtrGoGY.jpg"), kind: "movie" },
      { id: "tmdb:1400837", name: "Other Mommy", year: 2026, poster: poster("/fGRNCssTRrhYZxNzykGGCoMsAVq.jpg"), kind: "movie" },
      { id: "tmdb:1406492", name: "La venganza del Charro Negro", year: 2026, poster: poster("/tLshatfzePSxL77SddT64HUPjVG.jpg"), kind: "movie" },
      { id: "tmdb:1280115", name: "Way of the Warrior Kid", year: 2026, poster: poster("/atI81xXKNVah7PJFBo3aXqQKtnG.jpg"), kind: "movie" },
      { id: "tmdb:1538497", name: "Hexed", year: 2026, poster: poster("/yykeYKbDBM9eUMJUucaaDo2mi1p.jpg"), kind: "movie" },
      { id: "tmdb:1595124", name: "Steps", year: 2026, poster: poster("/jtfCcWZ3ZyKdgi0u7JVOxEOSSJP.jpg"), kind: "movie" },
      { id: "tmdb:1496696", name: "Breeder", year: 2026, poster: poster("/alsb3UC17kxIcytLWvwkmL0STgU.jpg"), kind: "movie" },
      { id: "tmdb:1458300", name: "The Mosquito Bowl", year: 2026, poster: poster("/wf5oOf7Em9bBoXniXiXvnGtZ6qs.jpg"), kind: "movie" },
      { id: "tmdb:1551025", name: "Guarding Stars", year: 2026, poster: poster("/5bsXFYXOlbzHBpl9mPaxmOPIQJ9.jpg"), kind: "movie" },
      { id: "tmdb:1765072", name: "You Can See Everything", year: 2026, poster: poster("/1CfIdJEAm3m1bgZ0jgjmZRxiCi5.jpg"), kind: "movie" },
    ],
  },
];

/** TMDB's discover address for one genre. No key: this is the public website, read politely. */
export function discoverUrl(genreId: string, kind: CatalogueKind = "movie", page = 1): string {
  const url = new URL(`https://www.themoviedb.org/discover/${kind}`);
  url.searchParams.set("with_genres", genreId);
  // Most-voted first: famous titles are the ones a streaming server is most likely to carry.
  url.searchParams.set("sort_by", "vote_count.desc");
  if (page > 1) url.searchParams.set("page", String(page));
  return url.toString();
}

/** A poster address from any size TMDB hands out, raised to something that reads on a TV. */
export function upgradePoster(src: string): string {
  const match = /^(https?:\/\/[^/]+\/t\/p\/)(?:w\d+|original)(?:_and_h\d+_face)?(\/.+)$/.exec(src);
  return match ? `${match[1]}w500${match[2]}` : src;
}

/**
 * The titles on a TMDB list page.
 *
 * Read by windows around each `/movie/<id>` or `/tv/<id>` address rather than by one exact selector:
 * the page ships its markup in two shapes (a server-rendered card list, and the same cards again for
 * the client), and both carry the id, the picture and the name within a few hundred characters of
 * each other. A window survives a redesign that a selector would not.
 */
export function parseCataloguePage(html: string, kind: CatalogueKind = "movie"): CatalogueTitle[] {
  const out: CatalogueTitle[] = [];
  const seen = new Set<string>();
  const linkRe = new RegExp(`/(?:movie|tv)/(\\d{1,9})(?:-[a-z0-9-]*)?`, "gi");

  for (let m = linkRe.exec(html); m; m = linkRe.exec(html)) {
    const id = m[1]!;
    if (seen.has(id)) continue;
    // Start at this card, not four hundred characters back: the previous card's poster and name are
    // right there, and borrowing them is how a nameless card gets a stranger's title.
    const before = html.slice(0, m.index);
    const cardStart = Math.max(before.lastIndexOf('class="card'), before.lastIndexOf("[!["));
    const start = cardStart >= 0 && m.index - cardStart < 2500 ? cardStart : Math.max(0, m.index - 400);
    const tail = html.slice(m.index);
    const nextCard = tail.search(/class="card|\[!\[/);
    // …and stop where the next card starts, for the same reason.
    const end = nextCard > 0 && nextCard < 900 ? m.index + nextCard : m.index + 700;
    const window = html.slice(start, end);

    // The picture: an image host path immediately around the link.
    const src =
      /(https:\/\/(?:media|image)\.themoviedb\.org\/t\/p\/[^"'\s)]+\.(?:jpg|png|webp))/i.exec(window)?.[1] ?? "";
    // The name: alt text, then a heading, then the markdown shape, then the slug.
    const alt = /alt=["']([^"']{1,120})["']/i.exec(window)?.[1];
    const heading = /<h2[^>]*>\s*([^<]{1,120})\s*<\/h2>/i.exec(window)?.[1];
    const bold = /\[\*\*([^*\]]{1,120})\*\*\]/.exec(window)?.[1];
    // The slug from *this* address, not from the card next door.
    const slugText = (() => {
      const slug = /^[a-z]+\/\d{1,9}-([a-z0-9-]{2,})$/i.exec(m[0])?.[1];
      if (!slug) return "";
      return slug.replace(/-/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase());
    })();
    const name = (alt || heading || bold || slugText || "").trim();
    if (!name) continue;

    // The nearest date in this card: a card can hold a release date and a "you might also like" year.
    const year = (() => {
      const found: Array<{ at: number; year: number }> = [];
      for (const re of [/(\d{4})-\d{2}-\d{2}/g, /[A-Z][a-z]+\s+\d{1,2},\s+(\d{4})/g]) {
        for (let hit = re.exec(window); hit; hit = re.exec(window)) {
          const value = Number(hit[1]);
          if (Number.isFinite(value) && value > 1870 && value < 2200) found.push({ at: hit.index, year: value });
        }
      }
      found.sort((a, b) => a.at - b.at);
      return found[0]?.year;
    })();

    seen.add(id);
    // A search page mixes films and shows, so the kind comes from the address that matched.
    const matchKind: CatalogueKind = /^tv\//i.test(m[0]) ? "tv" : kind;
    out.push({
      id: `tmdb:${id}`,
      name,
      ...(year ? { year } : {}),
      ...(src ? { poster: upgradePoster(src) } : {}),
      kind: matchKind,
    });
  }
  return out;
}

/**
 * The pages a normal streaming site has, by TMDB's own addresses.
 *
 * `popular` is what the site calls trending; `upcoming` is what it calls coming soon; `search` is how
 * somebody finds a film **by name**, which is the only way anybody wants to search.
 */
export function trendingUrl(kind: CatalogueKind): string {
  return kind === "tv" ? "https://www.themoviedb.org/tv" : "https://www.themoviedb.org/movie";
}

export function upcomingUrl(kind: CatalogueKind): string {
  return kind === "tv" ? "https://www.themoviedb.org/tv/upcoming" : "https://www.themoviedb.org/movie/upcoming";
}

export function searchUrl(query: string): string {
  const url = new URL("https://www.themoviedb.org/search");
  url.searchParams.set("query", query);
  return url.toString();
}

/** The kind the home page asks for when nobody says. */
export function defaultKind(): CatalogueKind {
  return "movie";
}

/** A rail for a genre, from a page, falling back to what the bundle knows. */
export function railFor(genreId: string, titles: CatalogueTitle[], kind: CatalogueKind = "movie"): CatalogueRail {
  // The bundled ids are films, so they only stand in for a film rail. A show rail with no answer is
  // dropped rather than filled with the wrong thing.
  const seed = kind === "movie" ? SEED_RAILS.find((r) => r.id === genreId) : undefined;
  const items = titles.length > 0 ? titles.slice(0, 20) : (seed?.items ?? []);
  return { id: genreId, label: genreLabel(genreId), items };
}
