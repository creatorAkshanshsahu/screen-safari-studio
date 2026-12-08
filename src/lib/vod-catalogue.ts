/**
 * Catalogue types, genre rails, and bundled first-paint results for Home, Movies and Series.
 *
 * The server enriches these titles from public metadata catalogues when they respond. The bundled
 * titles keep search and genre browsing useful when an upstream catalogue is slow or unavailable.
 * IDs remain inside links and API data; cards show titles, not provider identifiers.
 */

export type CatalogueKind = "movie" | "tv" | "anime" | "drama";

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
  /** TMDB/IMDb id or a provider title slug; ids stay in links/API, never in visible text. */
  id: string;
  name: string;
  year?: number;
  releaseDate?: string;
  poster?: string;
  backdrop?: string;
  overview?: string;
  rating?: number;
  popularity?: number;
  imdbId?: string;
  genres?: string[];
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
  { id: "12", label: "Adventure" },
  { id: "16", label: "Animation" },
  { id: "35", label: "Comedy" },
  { id: "80", label: "Crime" },
  { id: "99", label: "Documentary" },
  { id: "18", label: "Drama" },
  { id: "10751", label: "Family" },
  { id: "14", label: "Fantasy" },
  { id: "36", label: "History" },
  { id: "27", label: "Horror" },
  { id: "10402", label: "Music" },
  { id: "9648", label: "Mystery" },
  { id: "10749", label: "Romance" },
  { id: "878", label: "Sci-Fi" },
  { id: "53", label: "Thriller" },
  { id: "10752", label: "War" },
  { id: "37", label: "Western" },
];

export const DEFAULT_GENRES = GENRES.map((genre) => genre.id);

export function genreLabel(id: string): string {
  return GENRES.find((g) => g.id === id)?.label ?? "More";
}

function poster(path: string): string {
  return `https://media.themoviedb.org/t/p/w500${path.startsWith("/") ? path : `/${path}`}`;
}

function seedTitle(id: string, name: string, year: number, genres: string[]): CatalogueTitle {
  return { id, imdbId: id, name, year, genres, kind: "movie" };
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
      {
        id: "tmdb:1726",
        name: "Iron Man",
        year: 2008,
        poster: poster("/78lPtwv72eTNqFW9COBYI0dWDJa.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:801688",
        name: "Kalki 2898-AD",
        year: 2024,
        poster: poster("/xRKmgcRUpjDubuWdHWpnXsdytY5.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1003596",
        name: "Avengers: Doomsday",
        year: 2026,
        releaseDate: "2026-12-18",
        poster: poster("/1zqWkLwC1zLBBBtIWzmkmWeMWnT.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:969681",
        name: "Spider-Man: Brand New Day",
        year: 2026,
        poster: poster("/bjiS5ipwxb9JFy3XRRN4OAilSeX.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1300968",
        name: "The Hunger Games: Sunrise on the Reaping",
        year: 2026,
        releaseDate: "2026-11-20",
        poster: poster("/5ffVOGY3x3Sn3jovzvycJeizpks.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1368337",
        name: "The Odyssey",
        year: 2026,
        poster: poster("/5rhTDKUhPYvpdQIijFIs5VoWsON.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1153576",
        name: "Street Fighter",
        year: 2026,
        poster: poster("/dJPT2Uf12X6aFg8i5N67NTpIZ9t.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1423191",
        name: "Resident Evil",
        year: 2026,
        poster: poster("/gAgWJhUSQWCgtKR8170nMkYlBda.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1263337",
        name: "Heart of the Beast",
        year: 2026,
        poster: poster("/6sYemVUn79UPKz1ZsSG6kPU4RVy.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1741617",
        name: "Hansel & Gretel's Halloween",
        year: 2026,
        poster: poster("/taNnBPN5FrJqYxsiJIqAL0KhqZ.jpg"),
        kind: "movie",
      },
    ],
  },
  {
    id: "35",
    label: "Comedy",
    items: [
      {
        id: "tmdb:1303331",
        name: "Dhamaal 4",
        year: 2026,
        poster: poster("/95sjD0dRajtU6SKD6Gq6PtrGoGY.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1400837",
        name: "Other Mommy",
        year: 2026,
        poster: poster("/fGRNCssTRrhYZxNzykGGCoMsAVq.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1406492",
        name: "La venganza del Charro Negro",
        year: 2026,
        poster: poster("/tLshatfzePSxL77SddT64HUPjVG.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1280115",
        name: "Way of the Warrior Kid",
        year: 2026,
        poster: poster("/atI81xXKNVah7PJFBo3aXqQKtnG.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1538497",
        name: "Hexed",
        year: 2026,
        poster: poster("/yykeYKbDBM9eUMJUucaaDo2mi1p.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1595124",
        name: "Steps",
        year: 2026,
        poster: poster("/jtfCcWZ3ZyKdgi0u7JVOxEOSSJP.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1496696",
        name: "Breeder",
        year: 2026,
        poster: poster("/alsb3UC17kxIcytLWvwkmL0STgU.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1458300",
        name: "The Mosquito Bowl",
        year: 2026,
        poster: poster("/wf5oOf7Em9bBoXniXiXvnGtZ6qs.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1551025",
        name: "Guarding Stars",
        year: 2026,
        poster: poster("/5bsXFYXOlbzHBpl9mPaxmOPIQJ9.jpg"),
        kind: "movie",
      },
      {
        id: "tmdb:1765072",
        name: "You Can See Everything",
        year: 2026,
        poster: poster("/1CfIdJEAm3m1bgZ0jgjmZRxiCi5.jpg"),
        kind: "movie",
      },
    ],
  },
  {
    id: "878",
    label: "Sci-Fi",
    items: [
      seedTitle("tt1375666", "Inception", 2010, ["Action", "Sci-Fi", "Thriller"]),
      seedTitle("tt0816692", "Interstellar", 2014, ["Adventure", "Drama", "Sci-Fi"]),
      seedTitle("tt4154796", "Avengers: Endgame", 2019, ["Action", "Adventure", "Sci-Fi"]),
      seedTitle("tt15239678", "Dune: Part Two", 2024, ["Action", "Adventure", "Sci-Fi"]),
    ],
  },
  {
    id: "12",
    label: "Adventure",
    items: [
      seedTitle("tt0816692", "Interstellar", 2014, ["Adventure", "Drama", "Sci-Fi"]),
      seedTitle("tt15239678", "Dune: Part Two", 2024, ["Action", "Adventure", "Sci-Fi"]),
      seedTitle("tt0120737", "The Lord of the Rings: The Fellowship of the Ring", 2001, [
        "Adventure",
        "Fantasy",
      ]),
    ],
  },
  {
    id: "18",
    label: "Drama",
    items: [
      seedTitle("tt0111161", "The Shawshank Redemption", 1994, ["Drama", "Crime"]),
      seedTitle("tt0068646", "The Godfather", 1972, ["Drama", "Crime"]),
      seedTitle("tt6751668", "Parasite", 2019, ["Drama", "Thriller", "Comedy"]),
    ],
  },
  {
    id: "80",
    label: "Crime",
    items: [
      seedTitle("tt0468569", "The Dark Knight", 2008, ["Action", "Crime", "Drama"]),
      seedTitle("tt0068646", "The Godfather", 1972, ["Drama", "Crime"]),
      seedTitle("tt8946378", "Knives Out", 2019, ["Crime", "Mystery"]),
    ],
  },
  {
    id: "16",
    label: "Animation",
    items: [
      seedTitle("tt0114709", "Toy Story", 1995, ["Animation", "Family", "Comedy"]),
      seedTitle("tt0266543", "Finding Nemo", 2003, ["Animation", "Family", "Adventure"]),
      seedTitle("tt0245429", "Spirited Away", 2001, ["Animation", "Fantasy"]),
    ],
  },
  {
    id: "10751",
    label: "Family",
    items: [
      seedTitle("tt0114709", "Toy Story", 1995, ["Animation", "Family", "Comedy"]),
      seedTitle("tt0266543", "Finding Nemo", 2003, ["Animation", "Family", "Adventure"]),
    ],
  },
  {
    id: "10749",
    label: "Romance",
    items: [
      seedTitle("tt0120338", "Titanic", 1997, ["Drama", "Romance"]),
      seedTitle("tt3783958", "La La Land", 2016, ["Drama", "Music", "Romance"]),
    ],
  },
  {
    id: "27",
    label: "Horror",
    items: [
      seedTitle("tt1457767", "The Conjuring", 2013, ["Horror", "Mystery"]),
      seedTitle("tt5052448", "Get Out", 2017, ["Horror", "Mystery", "Thriller"]),
    ],
  },
  {
    id: "9648",
    label: "Mystery",
    items: [
      seedTitle("tt8946378", "Knives Out", 2019, ["Crime", "Mystery"]),
      seedTitle("tt1457767", "The Conjuring", 2013, ["Horror", "Mystery"]),
    ],
  },
  {
    id: "10402",
    label: "Music",
    items: [
      seedTitle("tt2582802", "Whiplash", 2014, ["Drama", "Music"]),
      seedTitle("tt3783958", "La La Land", 2016, ["Drama", "Music", "Romance"]),
    ],
  },
  {
    id: "10752",
    label: "War",
    items: [
      seedTitle("tt0120815", "Saving Private Ryan", 1998, ["Drama", "War"]),
      seedTitle("tt0253474", "The Pianist", 2002, ["Drama", "War"]),
    ],
  },
  {
    id: "37",
    label: "Western",
    items: [
      seedTitle("tt0060196", "The Good, the Bad and the Ugly", 1966, ["Western"]),
      seedTitle("tt0105695", "Unforgiven", 1992, ["Drama", "Western"]),
    ],
  },
  {
    id: "99",
    label: "Documentary",
    items: [
      seedTitle("tt7775622", "Free Solo", 2018, ["Documentary"]),
      seedTitle("tt12888462", "My Octopus Teacher", 2020, ["Documentary"]),
    ],
  },
  {
    id: "36",
    label: "History",
    items: [
      seedTitle("tt0108052", "Schindler's List", 1993, ["Drama", "History", "War"]),
      seedTitle("tt2119532", "Hacksaw Ridge", 2016, ["Drama", "History", "War"]),
    ],
  },
  {
    id: "14",
    label: "Fantasy",
    items: [
      seedTitle("tt0120737", "The Lord of the Rings: The Fellowship of the Ring", 2001, [
        "Adventure",
        "Fantasy",
      ]),
      seedTitle("tt0241527", "Harry Potter and the Sorcerer's Stone", 2001, [
        "Adventure",
        "Fantasy",
      ]),
    ],
  },
  {
    id: "53",
    label: "Thriller",
    items: [
      seedTitle("tt1375666", "Inception", 2010, ["Action", "Sci-Fi", "Thriller"]),
      seedTitle("tt5052448", "Get Out", 2017, ["Horror", "Mystery", "Thriller"]),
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
    const start =
      cardStart >= 0 && m.index - cardStart < 2500 ? cardStart : Math.max(0, m.index - 400);
    const tail = html.slice(m.index);
    const nextCard = tail.search(/class="card|\[!\[/);
    // …and stop where the next card starts, for the same reason.
    const end = nextCard > 0 && nextCard < 900 ? m.index + nextCard : m.index + 700;
    const window = html.slice(start, end);

    // The picture: an image host path immediately around the link.
    const src =
      /(https:\/\/(?:media|image)\.themoviedb\.org\/t\/p\/[^"'\s)]+\.(?:jpg|png|webp))/i.exec(
        window,
      )?.[1] ?? "";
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
          if (Number.isFinite(value) && value > 1870 && value < 2200)
            found.push({ at: hit.index, year: value });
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
  return kind === "tv"
    ? "https://www.themoviedb.org/tv/upcoming"
    : "https://www.themoviedb.org/movie/upcoming";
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
export function railFor(
  genreId: string,
  titles: CatalogueTitle[],
  kind: CatalogueKind = "movie",
): CatalogueRail {
  // The bundled ids are films, so they only stand in for a film rail. A show rail with no answer is
  // dropped rather than filled with the wrong thing.
  const seed = kind === "movie" ? SEED_RAILS.find((r) => r.id === genreId) : undefined;
  const items = titles.length > 0 ? titles.slice(0, 20) : (seed?.items ?? []);
  return { id: genreId, label: genreLabel(genreId), items };
}
