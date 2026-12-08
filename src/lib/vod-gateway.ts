import {
  DEFAULT_GENRES,
  GENRES,
  SEED_RAILS,
  defaultKind,
  type CatalogueKind,
  type CatalogueRail,
  type CatalogueTitle,
} from "@/lib/vod-catalogue";
import { slugifyTitle } from "@/lib/players";
import { TVMAZE_SEED } from "@/lib/tvmaze-seed";

const PIRATE_CATALOGUE = "https://embed.theogpiratebot.online/api/v1/catalog";
const TVMAZE_SHOWS = "https://api.tvmaze.com/shows?page=0";
const TVMAZE_SEARCH = "https://api.tvmaze.com/search/shows";
const IMDB_SUGGEST = "https://v2.sg.media-imdb.com/suggestion/x";
const CINEMETA_CATALOG = "https://cinemeta-catalogs.strem.io/top/catalog";
const CACHE_MS = 15 * 60 * 1000;
const cache = new Map<string, { at: number; value: unknown }>();
const inFlight = new Map<string, Promise<unknown>>();
const UA = "Mozilla/5.0 (compatible; StreamrCatalogue/1.0)";

function cached<T>(key: string, read: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return Promise.resolve(hit.value as T);
  const running = inFlight.get(key);
  if (running) return running as Promise<T>;
  const work = read()
    .then((value) => {
      if (value != null) cache.set(key, { at: Date.now(), value });
      return value;
    })
    .catch(() => null as T)
    .finally(() => inFlight.delete(key));
  inFlight.set(key, work);
  return work;
}

async function readJson<T>(url: string, key: string): Promise<T | null> {
  return cached<T | null>(key, async () => {
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": UA },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  });
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}
function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
function number(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : undefined;
}
function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
function imageUrl(value: unknown): string | undefined {
  if (typeof value === "string" && /^https?:\/\//i.test(value)) return value;
  const obj = record(value);
  return text(obj?.["original"]) ?? text(obj?.["medium"]) ?? text(obj?.["url"]);
}
function firstArray(source: Record<string, unknown>, keys: string[]): unknown[] {
  for (const key of keys) if (Array.isArray(source[key])) return source[key] as unknown[];
  return [];
}

/** Normalizes the bot's response without assuming its envelope/property naming. */
export function normalizePirateCatalogue(payload: unknown): CatalogueTitle[] {
  const root = record(payload);
  if (!root) return [];
  const raw = [
    ...firstArray(root, ["movies", "items", "results", "catalog", "titles"]),
    ...firstArray(root, ["series", "shows", "tv", "anime", "drama"]),
  ];
  const titles: CatalogueTitle[] = [];
  const seen = new Set<string>();
  for (const candidate of raw) {
    const item = record(candidate);
    if (!item) continue;
    const name = text(item["title"]) ?? text(item["name"]);
    const tmdb = number(item["tmdbId"] ?? item["tmdb_id"] ?? item["id"]);
    const imdb = text(item["imdbId"]) ?? text(item["imdb_id"]) ?? text(item["imdb"]);
    const kindValue = (text(item["type"]) ?? "movie").toLowerCase();
    const kind: CatalogueKind = /anime/.test(kindValue)
      ? "anime"
      : /drama/.test(kindValue)
        ? "drama"
        : /(tv|series|show)/.test(kindValue)
          ? "tv"
          : "movie";
    const releaseDate =
      text(item["releaseDate"]) ?? text(item["release_date"]) ?? text(item["firstAirDate"]);
    const year =
      number(item["year"]) ?? (releaseDate ? Number(releaseDate.slice(0, 4)) : undefined);
    const namedSlug = slugifyTitle(name ?? "");
    const yearSlug = year && !namedSlug.includes(String(year)) ? `${namedSlug}-${year}` : namedSlug;
    const slug = text(item["slug"]) ?? yearSlug;
    const id =
      kind === "anime" || kind === "drama"
        ? `${kind}:${slug}`
        : (imdb?.match(/^tt\d{6,}$/i)?.[0]?.toLowerCase() ??
          (tmdb ? `tmdb:${Math.floor(tmdb)}` : ""));
    if (!name || !id || seen.has(id)) continue;
    seen.add(id);
    const rawGenres = item["genres"] ?? item["genre"];
    const genres = (
      Array.isArray(rawGenres)
        ? rawGenres
        : typeof rawGenres === "string"
          ? rawGenres.split(",")
          : []
    )
      .map((g) => (typeof g === "string" ? g.trim() : text(record(g)?.["name"])))
      .filter((g): g is string => Boolean(g));
    const poster = imageUrl(item["poster"] ?? item["posterUrl"]);
    const backdrop = imageUrl(item["backdrop"] ?? item["backdropUrl"]);
    const overview = text(item["overview"]) ?? text(item["summary"]);
    const rating = number(item["rating"]);
    const popularity = number(item["popularity"]);
    titles.push({
      id,
      name,
      kind,
      ...(year ? { year } : {}),
      ...(releaseDate ? { releaseDate } : {}),
      ...(poster ? { poster } : {}),
      ...(backdrop ? { backdrop } : {}),
      ...(overview ? { overview } : {}),
      ...(rating !== undefined ? { rating } : {}),
      ...(popularity !== undefined ? { popularity } : {}),
      ...(imdb ? { imdbId: imdb } : {}),
      ...(genres.length ? { genres } : {}),
    });
  }
  return titles;
}

function tvMazeTitle(candidate: unknown): CatalogueTitle | null {
  const show = record(candidate);
  if (!show) return null;
  const name = text(show["name"]);
  const external = record(show["externals"]);
  const imdbId = text(external?.["imdb"])?.toLowerCase();
  if (!name || !imdbId || !/^tt\d{6,}$/.test(imdbId)) return null;
  const genres = list(show["genres"])
    .map((g) => text(g))
    .filter((g): g is string => Boolean(g));
  const anime = genres.some((g) => g.toLowerCase() === "anime");
  const drama = !anime && genres.some((g) => g.toLowerCase() === "drama");
  const kind: CatalogueKind = anime ? "anime" : drama ? "drama" : "tv";
  const image = record(show["image"]);
  const poster = imageUrl(image);
  const premiered = text(show["premiered"]);
  const year = premiered ? Number(premiered.slice(0, 4)) : undefined;
  const rating = number(record(show["rating"])?.["average"]);
  const summary = text(show["summary"])
    ?.replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const baseSlug = slugifyTitle(name);
  const titleSlug = year && !baseSlug.includes(String(year)) ? `${baseSlug}-${year}` : baseSlug;
  return {
    id: anime || drama ? `${kind}:${titleSlug}` : imdbId,
    name,
    kind,
    ...(premiered ? { releaseDate: premiered } : {}),
    ...(year ? { year } : {}),
    ...(poster ? { poster } : {}),
    ...(summary ? { overview: summary } : {}),
    ...(rating !== undefined ? { rating } : {}),
    imdbId,
    ...(genres.length ? { genres } : {}),
  };
}

function normalizeCinemeta(payload: unknown): CatalogueTitle[] {
  const root = record(payload);
  const raw = Array.isArray(root?.["metas"]) ? (root["metas"] as unknown[]) : [];
  return raw.flatMap((candidate) => {
    const item = record(candidate);
    if (!item) return [];
    const name = text(item["name"]);
    const imdbId = (text(item["imdb_id"]) ?? text(item["id"]) ?? "").toLowerCase();
    if (!name || !/^tt\d{6,}$/.test(imdbId)) return [];
    const sourceType = (text(item["type"]) ?? "movie").toLowerCase();
    const genres = (
      Array.isArray(item["genres"])
        ? item["genres"]
        : Array.isArray(item["genre"])
          ? item["genre"]
          : []
    )
      .map((entry) => text(entry))
      .filter((entry): entry is string => Boolean(entry));
    const isAnime = genres.some((genre) => ["anime", "animation"].includes(genre.toLowerCase()));
    const kind: CatalogueKind = isAnime
      ? "anime"
      : sourceType === "series" || sourceType === "tv"
        ? "tv"
        : "movie";
    const released = text(item["released"]);
    const yearText = text(item["year"]);
    const year = Number((yearText ?? released?.slice(0, 4) ?? "").match(/\d{4}/)?.[0]);
    const poster = imageUrl(item["poster"]);
    const backdrop = imageUrl(item["background"]);
    const rating = number(item["imdbRating"]);
    const popularity = number(item["popularity"]);
    const overview = text(item["description"]);
    const slug = slugifyTitle(name);
    return [
      {
        id: isAnime
          ? `anime:${year && !slug.includes(String(year)) ? `${slug}-${year}` : slug}`
          : imdbId,
        imdbId,
        name,
        kind,
        ...(year > 0 ? { year } : {}),
        ...(released && /^\d{4}-\d{2}-\d{2}/.test(released)
          ? { releaseDate: released.slice(0, 10) }
          : {}),
        ...(poster ? { poster } : {}),
        ...(backdrop ? { backdrop } : {}),
        ...(overview ? { overview } : {}),
        ...(rating !== undefined ? { rating } : {}),
        ...(popularity !== undefined ? { popularity } : {}),
        ...(genres.length ? { genres } : {}),
      },
    ];
  });
}

async function pirateTitles(): Promise<CatalogueTitle[]> {
  const payload = await readJson<unknown>(PIRATE_CATALOGUE, "pirate-catalogue");
  return normalizePirateCatalogue(payload);
}
async function cinemetaTitles(kind: CatalogueKind): Promise<CatalogueTitle[]> {
  const cinemetaKind = kind === "movie" ? "movie" : "series";
  const payload = await readJson<unknown>(
    `${CINEMETA_CATALOG}/${cinemetaKind}/top.json`,
    `cinemeta:${cinemetaKind}`,
  );
  return normalizeCinemeta(payload);
}
async function tvMazeTitles(): Promise<CatalogueTitle[]> {
  const payload = await readJson<unknown>(TVMAZE_SHOWS, "tvmaze-shows-page-0");
  const live = list(payload)
    .map(tvMazeTitle)
    .filter((item): item is CatalogueTitle => Boolean(item));
  return dedupeTitles([...live, ...TVMAZE_SEED]);
}

export function normalizeImdbSuggestions(payload: unknown): CatalogueTitle[] {
  const data = list(record(payload)?.["d"]);
  return data.flatMap((candidate) => {
    const item = record(candidate);
    const id = text(item?.["id"])?.toLowerCase();
    const name = text(item?.["l"]);
    if (!id || !/^tt\d{6,}$/.test(id) || !name) return [];
    const queryType = (text(item?.["qid"]) ?? text(item?.["q"]) ?? "").toLowerCase();
    const isTv =
      queryType.includes("tvseries") ||
      queryType.includes("tv-series") ||
      queryType.includes("tvmini");
    const isMovie = ["movie", "feature", "short", "tvmovie"].includes(queryType);
    if (!isMovie && !isTv) return [];
    const year = number(item?.["y"]);
    const image = imageUrl(record(item?.["i"])?.["imageUrl"]);
    const slug = slugifyTitle(name);
    const isAnime = queryType.includes("animation") || queryType.includes("anime");
    return [
      {
        id: isAnime
          ? `anime:${year && !slug.includes(String(year)) ? `${slug}-${year}` : slug}`
          : id,
        imdbId: id,
        name,
        kind: isAnime ? ("anime" as const) : isTv ? ("tv" as const) : ("movie" as const),
        ...(year ? { year } : {}),
        ...(image ? { poster: image } : {}),
      },
    ];
  });
}

async function imdbSuggestions(query: string): Promise<CatalogueTitle[]> {
  const address = `${IMDB_SUGGEST}/${encodeURIComponent(query)}.json`;
  const payload = await readJson<unknown>(address, `imdb-suggest:${query.toLowerCase()}`);
  return normalizeImdbSuggestions(payload);
}

const TMDB_GENRE_NAME: Record<string, string> = {
  action: "28",
  adventure: "12",
  animation: "16",
  anime: "16",
  comedy: "35",
  crime: "80",
  documentary: "99",
  drama: "18",
  family: "10751",
  fantasy: "14",
  history: "36",
  horror: "27",
  music: "10402",
  mystery: "9648",
  romance: "10749",
  "science-fiction": "878",
  "sci-fi": "878",
  thriller: "53",
  war: "10752",
  western: "37",
};
function genreIdFor(name: string): string | undefined {
  return TMDB_GENRE_NAME[name.toLowerCase().replace(/\s+/g, "-")];
}
function byKind(items: CatalogueTitle[], kind: CatalogueKind): CatalogueTitle[] {
  if (kind === "tv") return items.filter((item) => item.kind === "tv" || item.kind === "drama");
  return items.filter((item) => item.kind === kind);
}
function freshFirst(items: CatalogueTitle[]): CatalogueTitle[] {
  return [...items].sort((a, b) =>
    (b.releaseDate ?? `${b.year ?? 0}`).localeCompare(a.releaseDate ?? `${a.year ?? 0}`),
  );
}
function popularFirst(items: CatalogueTitle[]): CatalogueTitle[] {
  return [...items].sort(
    (a, b) => (b.popularity ?? b.rating ?? 0) - (a.popularity ?? a.rating ?? 0),
  );
}
function dedupeTitles(items: CatalogueTitle[]): CatalogueTitle[] {
  return items.filter(
    (item, index, all) => all.findIndex((candidate) => candidate.id === item.id) === index,
  );
}

async function sourceTitles(
  kind: CatalogueKind,
): Promise<{ items: CatalogueTitle[]; source: string }> {
  if (kind === "movie") {
    const [pirate, cinemeta] = await Promise.all([pirateTitles(), cinemetaTitles("movie")]);
    const bundle = dedupeTitles(SEED_RAILS.flatMap((rail) => rail.items));
    const live = dedupeTitles([...byKind(pirate, "movie"), ...byKind(cinemeta, "movie")]);
    const items = dedupeTitles([...live, ...bundle]);
    if (live.length) {
      const source =
        pirate.length && cinemeta.length
          ? "piratebot+cinemeta"
          : pirate.length
            ? "piratebot"
            : "cinemeta";
      return { items, source };
    }
    return { items, source: "bundle" };
  }
  const [tvmaze, cinemeta] = await Promise.all([tvMazeTitles(), cinemetaTitles("tv")]);
  const pool = dedupeTitles([...tvmaze, ...cinemeta]);
  const items = byKind(pool, kind);
  return { items, source: cinemeta.length ? "cinemeta+tvmaze" : "tvmaze" };
}

export async function catalogueFor(
  genres: string[],
  kind: CatalogueKind,
): Promise<{ rails: CatalogueRail[]; source: string }> {
  const catalog = await sourceTitles(kind);
  const items = catalog.items;
  const source = catalog.source;
  const wanted = genres.length ? genres : DEFAULT_GENRES;
  const visibleGenres = wanted.filter(
    (genre) => !(kind === "anime" && genre === "16") && !(kind === "drama" && genre === "18"),
  );
  const rails: CatalogueRail[] = [];
  for (const genre of visibleGenres) {
    const known = GENRES.find((entry) => entry.id === genre);
    const matches = items.filter((item) => item.genres?.some((name) => genreIdFor(name) === genre));
    const seed =
      kind === "movie" ? (SEED_RAILS.find((rail) => rail.id === genre)?.items ?? []) : [];
    const displayed = matches.length ? matches : seed;
    if (displayed.length)
      rails.push({ id: genre, label: known?.label ?? "More", items: displayed.slice(0, 30) });
  }
  const label =
    kind === "movie"
      ? "All Movies"
      : kind === "tv"
        ? "All Series"
        : kind === "anime"
          ? "Anime"
          : "Drama";
  if (items.length) rails.unshift({ id: `all-${kind}`, label, items: items.slice(0, 60) });
  return { rails, source };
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

/** Server-side JSON catalogue proxy. Browser fetches only same-origin `/api/vod/*` URLs. */
export async function maybeHandleVodRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/vod/")) return null;
  const rawKind = url.searchParams.get("kind");
  const kind: CatalogueKind =
    rawKind === "tv" || rawKind === "anime" || rawKind === "drama" ? rawKind : defaultKind();

  if (url.pathname === "/api/vod/catalogue") {
    const genres = (url.searchParams.get("genres") ?? "")
      .split(",")
      .map((g) => g.trim())
      .filter((g) => GENRES.some((known) => known.id === g));
    const result = await catalogueFor(genres, kind);
    return json({ ok: true, kind, ...result });
  }
  if (url.pathname === "/api/vod/trending" || url.pathname === "/api/vod/most-watched") {
    const catalog = await sourceTitles(kind);
    const items = popularFirst(catalog.items);
    return json({ ok: true, kind, source: catalog.source, items: items.slice(0, 40) });
  }
  if (url.pathname === "/api/vod/new-releases") {
    const catalog = await sourceTitles(kind);
    const today = new Date().toISOString().slice(0, 10);
    const yearFloor = new Date().getUTCFullYear() - 2;
    const items = freshFirst(catalog.items)
      .filter((item) => {
        if (item.releaseDate)
          return item.releaseDate <= today && item.releaseDate >= `${yearFloor}-01-01`;
        return Boolean(
          item.year && item.year >= yearFloor && item.year <= new Date().getUTCFullYear(),
        );
      })
      .slice(0, 40);
    return json({ ok: true, kind, source: catalog.source, items });
  }
  if (url.pathname === "/api/vod/upcoming") {
    const catalog = await sourceTitles(kind);
    const today = new Date().toISOString().slice(0, 10);
    const currentYear = new Date().getUTCFullYear();
    const items = freshFirst(catalog.items).filter((item) =>
      item.releaseDate ? item.releaseDate >= today : Boolean(item.year && item.year > currentYear),
    );
    return json({ ok: true, kind, source: catalog.source, items });
  }
  if (url.pathname === "/api/vod/search") {
    const query = (url.searchParams.get("q") ?? "").trim();
    if (query.length < 2) return json({ ok: true, query, items: [] });
    const [pirate, tvPayload, imdb] = await Promise.all([
      pirateTitles(),
      readJson<unknown>(
        `${TVMAZE_SEARCH}?q=${encodeURIComponent(query)}`,
        `tvmaze-search:${query.toLowerCase()}`,
      ),
      imdbSuggestions(query),
    ]);
    const shows = list(tvPayload)
      .map((entry) => tvMazeTitle(record(entry)?.["show"]))
      .filter((item): item is CatalogueTitle => Boolean(item));
    const lowerQuery = query.toLowerCase();
    const localTitles = dedupeTitles([...SEED_RAILS.flatMap((rail) => rail.items), ...TVMAZE_SEED]);
    const localMatches = localTitles.filter((item) => item.name.toLowerCase().includes(lowerQuery));
    const exactMovies = pirate.filter((item) => item.name.toLowerCase().includes(lowerQuery));
    const shownNames = new Set(shows.map((item) => item.name.trim().toLowerCase()));
    const imdbOnly = imdb.filter(
      (item) =>
        item.name.toLowerCase().includes(lowerQuery) &&
        !shownNames.has(item.name.trim().toLowerCase()),
    );
    const items = dedupeTitles([...shows, ...exactMovies, ...imdbOnly, ...localMatches]).slice(
      0,
      60,
    );
    const source = items.length
      ? shows.length || imdb.length || pirate.length
        ? "live+bundle"
        : "bundle"
      : "none";
    return json({ ok: true, query, source, items });
  }
  return null;
}
