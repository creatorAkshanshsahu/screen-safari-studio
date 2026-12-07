/**
 * Players for films and shows, and the language they should speak.
 *
 * Two embeds, both documented by their owners, both good at different things:
 *
 *   TGVID X   `https://tgvidx.lovable.app/embed/movie/{tmdbId}`
 *             `…/embed/tv/{tmdbId}/{season}/{episode}` — TMDB ids only, and the one that takes a
 *             **language**: `lang=hi` picks a Hindi server and a Hindi audio track and lists the
 *             Hindi-dub servers first. It also posts playback events to the page that frames it, so
 *             "continue watching" can be real rather than decorative.
 *
 *   VidEmbed  `https://vidembed.sumanonline.com/auto?type=…&id=…&embed=1` — takes a TMDB id *or* an
 *             IMDb id, which is why it still matters: a title known only by `tt…` can play here and
 *             nowhere else.
 *
 * Neither accepts the other's dialect, so the app decides rather than making the viewer find out by
 * clicking. A TMDB id gets TGVID X first; an IMDb id gets VidEmbed, and says so.
 */

export type PlayerId = "tgvidx" | "vidembed" | "autoembed" | "anime" | "drama";

export interface PlayerServer {
  id: PlayerId;
  label: string;
  /** One line for the UI: what this server is better at. */
  note: string;
  takesTmdb: boolean;
  takesImdb: boolean;
}

export const PLAYERS: PlayerServer[] = [
  { id: "autoembed", label: "AutoEmbed", note: "Movie and series player", takesTmdb: true, takesImdb: true },
  { id: "anime", label: "Anime", note: "Anime episode player", takesTmdb: false, takesImdb: false },
  { id: "drama", label: "Drama", note: "Drama episode player", takesTmdb: false, takesImdb: false },
  {
    id: "tgvidx",
    label: "TGVID X",
    note: "server 1 — picks a Hindi server and audio track",
    takesTmdb: true,
    takesImdb: false,
  },
  {
    id: "vidembed",
    label: "VidEmbed",
    note: "server 2 — takes an IMDb id too",
    takesTmdb: true,
    takesImdb: true,
  },
];

export type LangCode = "hi" | "eng" | "tam" | "tel" | "jap";

export const LANGUAGES: Array<{ code: LangCode; label: string }> = [
  { code: "hi", label: "Hindi" },
  { code: "eng", label: "English" },
  { code: "tam", label: "Tamil" },
  { code: "tel", label: "Telugu" },
  { code: "jap", label: "Japanese" },
];

/** Hindi first: it is the language this app's viewers have asked for, twice. */
export const DEFAULT_LANGUAGE: LangCode = "hi";

const LANG_KEY = "streamr.lang.v1";

export function readLanguage(): LangCode {
  try {
    const raw = window.localStorage.getItem(LANG_KEY);
    if (raw && LANGUAGES.some((l) => l.code === raw)) return raw as LangCode;
  } catch {
    // A refused store is not a refused preference.
  }
  return DEFAULT_LANGUAGE;
}

export function writeLanguage(lang: LangCode): void {
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Nothing to do: the choice still holds for this page.
  }
}

/** The TMDB id inside a title ref, when there is one. `tmdb:27205` and `27205` both give `27205`. */
export function tmdbIdOf(ref: string): string | null {
  const raw = ref.trim();
  const prefixed = /^tmdb[-:](\d{1,9})$/i.exec(raw);
  if (prefixed) return prefixed[1] ?? null;
  if (/^\d{1,9}$/.test(raw)) return raw;
  return null;
}

/** Which servers can play this title at all. */
export function availablePlayers(ref: string): PlayerId[] {
  const serial = /^(anime|drama):([a-z0-9]+(?:-[a-z0-9]+)*)$/i.exec(ref.trim());
  if (serial?.[1]) return [serial[1].toLowerCase() === "anime" ? "anime" : "drama"];
  const tmdb = tmdbIdOf(ref);
  const imdb = /^tt\d{6,}$/i.test(ref.trim());
  const out: PlayerId[] = [];
  for (const server of PLAYERS) {
    if ((tmdb || imdb) && server.id === "autoembed") out.push(server.id);
    if (tmdb && server.id === "tgvidx") out.push(server.id);
    if ((tmdb || imdb) && server.id === "vidembed") out.push(server.id);
  }
  return out.sort((a, b) => ["tgvidx", "vidembed", "autoembed"].indexOf(a) - ["tgvidx", "vidembed", "autoembed"].indexOf(b));
}

/** The server to use: what was asked for when it can play the title, else the best that can. */
export function resolvePlayer(ref: string, preferred?: PlayerId | null): PlayerId | null {
  const can = availablePlayers(ref);
  if (can.length === 0) return null;
  if (preferred && can.includes(preferred)) return preferred;
  return can[0] ?? null;
}

export type PlaybackOptions = {
  season?: number | undefined;
  episode?: number | undefined;
  lang?: LangCode | undefined;
  /** Seconds to start at, for "continue watching". */
  startAt?: number | undefined;
  color?: string | undefined;
  server?: number | undefined;
};

/** AutoEmbed uses IDs for films/shows and exact title slugs for anime/drama. */
export function autoembedUrl(ref: string, options: PlaybackOptions = {}): string | null {
  const serial = /^(anime|drama):([a-z0-9]+(?:-[a-z0-9]+)*)$/i.exec(ref.trim());
  const id = tmdbIdOf(ref) ?? (/^tt\d{6,}$/i.test(ref.trim()) ? ref.trim().toLowerCase() : null);
  const episode = Math.max(1, Math.floor(options.episode ?? 1));
  const season = Math.max(1, Math.floor(options.season ?? 1));
  let url: URL;
  if (serial?.[1] && serial[2]) {
    url = new URL(`https://${serial[1].toLowerCase()}.autoembed.cc/embed/${serial[2]}-episode-${episode}`);
  } else if (id) {
    url = new URL(`https://player.autoembed.app/embed/${options.season ? `tv/${id}/${season}/${episode}` : `movie/${id}`}`);
  } else return null;
  if (options.server && Number.isInteger(options.server) && options.server > 0) url.searchParams.set("server", String(options.server));
  return url.toString();
}

/**
 * TGVID X's documented address.
 *
 * `lang` is documented as: "Preferred audio language. Picks a server and audio track in that
 * language when available; Hindi-dub servers are listed first." That sentence is the whole reason
 * this file exists.
 */
export function tgvidxUrl(tmdbId: string, options: PlaybackOptions = {}): string {
  const movie = !options.season;
  const path = movie
    ? `/embed/movie/${encodeURIComponent(tmdbId)}`
    : `/embed/tv/${encodeURIComponent(tmdbId)}/${options.season}/${options.episode ?? 1}`;
  const url = new URL(`https://tgvidx.lovable.app${path}`);
  url.searchParams.set("color", (options.color ?? "#e11d2e").replace(/^#/, ""));
  if (options.lang) url.searchParams.set("lang", options.lang);
  if (options.startAt && options.startAt > 5) url.searchParams.set("t", String(Math.floor(options.startAt)));
  return url.toString();
}

/** VidEmbed's documented address, unchanged from the film branch. */
export function vidembedTitleUrl(ref: string, options: PlaybackOptions = {}): string {
  const tmdb = tmdbIdOf(ref);
  const id = tmdb ?? ref.trim().toLowerCase();
  const url = new URL("https://vidembed.sumanonline.com/auto");
  url.searchParams.set("type", options.season ? "tv" : "movie");
  url.searchParams.set("id", id);
  if (options.season) url.searchParams.set("season", String(options.season));
  if (options.episode) url.searchParams.set("episode", String(options.episode));
  url.searchParams.set("brand", "Streamr");
  url.searchParams.set("color", (options.color ?? "#06b6d4").replace(/^#/, ""));
  url.searchParams.set("embed", "1");
  return url.toString();
}

/** The address for a title on a chosen server, or null when that server cannot play it. */
export function playerUrl(ref: string, player: PlayerId, options: PlaybackOptions = {}): string | null {
  if (!availablePlayers(ref).includes(player)) return null;
  if (player === "autoembed" || player === "anime" || player === "drama") return autoembedUrl(ref, options);
  if (player === "tgvidx") {
    const tmdb = tmdbIdOf(ref);
    return tmdb ? tgvidxUrl(tmdb, options) : null;
  }
  return vidembedTitleUrl(ref, options);
}

/** Everything a page needs to say about a server choice, without repeating it in three places. */
export function playerNote(player: PlayerId): string {
  return PLAYERS.find((p) => p.id === player)?.note ?? "";
}
