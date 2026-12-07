/**
 * VidEmbed: a film and show player that resolves its own stream.
 *
 * `vidembed.sumanonline.com/auto` is the piece this app never had. Our films and shows were a
 * mock -- invented titles, a poster gradient, buttons that moved nothing -- because a real film
 * needs a stream, and a stream needs a resolver with servers behind it. This one has both, and it
 * publishes its contract in plain sight:
 *
 *     https://vidembed.sumanonline.com/auto?type=movie&id=tt1375666&brand=…&color=…&embed=1
 *
 * Ask it that, with an IMDb or TMDB id, and it loads its own player, picks a server (Citadel,
 * MovieBox, Knight…), and plays the film with audio tracks and subtitles. `type=tv` plus season and
 * episode does the same for a show. Its address is a film's address the way a playlist address is a
 * channel's address: not a stream, but a thing that produces one.
 *
 * Two rules this module keeps:
 *
 *  - an id the film side understands is `tt…` (IMDb) or `tmdb:…` (TMDB). A *bare number* is a live
 *    channel number everywhere else in this app -- `/watch/2524` is a channel -- so a TMDB id is
 *    always written with its prefix, and the lookup box adds it for you;
 *  - the id is passed through to the embed untouched. Nothing here pretends to know which film a
 *    number is, because guessing would put the wrong picture under the right name.
 */

export const VIDEMBED_BASE = "https://vidembed.sumanonline.com/auto";

export type TitleRef = {
  /** The id to give the embed: `tt1375666` or `tmdb:27205`. */
  ref: string;
  /** `movie` for a film, `tv` for a show. */
  type: "movie" | "tv";
};

export type VidEmbedOptions = {
  brand?: string | undefined;
  color?: string | undefined;
  season?: number | undefined;
  episode?: number | undefined;
  autoplay?: boolean | undefined;
};

/**
 * The id to give VidEmbed, or null when the string is not an id at all.
 *
 * `options.strict` is for the *path*: there a bare number is a live channel (`/watch/2524`), so a
 * film id must be written as `tt…` or `tmdb:…`. The lookup box is not strict -- somebody typing
 * `27205` means a film -- and it is the only place that makes that assumption for them.
 */
export function normalizeTitleRef(input: string, options: { strict?: boolean } = {}): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (/^(anime|drama):[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(raw)) return raw.toLowerCase();

  // A pasted address: take the id out of it rather than refusing what people actually paste.
  const imdbFromUrl = /imdb\.com\/title\/(tt\d{6,})/i.exec(raw)?.[1];
  if (imdbFromUrl) return imdbFromUrl.toLowerCase();
  const tmdbFromUrl = /themoviedb\.org\/(?:movie|tv)\/(\d+)/i.exec(raw)?.[1];
  if (tmdbFromUrl) return `tmdb:${tmdbFromUrl}`;

  const imdb = /^(tt\d{6,})$/i.exec(raw)?.[1];
  if (imdb) return imdb.toLowerCase();

  // `tmdb:1726` or `tmdb-1726`: a path cannot carry a colon without it being escaped, so the two
  // spellings are both accepted and both mean the same id.
  const prefixed = /^tmdb[-:](\d{1,9})$/i.exec(raw)?.[1];
  if (prefixed) return `tmdb:${prefixed}`;

  // A bare number is a channel number to the rest of this app, so it is only a film id when the
  // caller has said so: the lookup box does by passing it here.
  const bare = /^(\d{1,9})$/.exec(raw)?.[1];
  if (bare && !options.strict) return `tmdb:${bare}`;

  return null;
}

/** A title id as this app writes it in a path: `tt…`, `tmdb:…`, or a season/episode pair. */
export function titleRefParts(id: string): { ref: string; season?: number; episode?: number } | null {
  const raw = decodeURIComponent(id).trim();
  // `tt11198330/2/3` and `tmdb:94997-s2e3` are both accepted, because links get shared.
  const sliced = /^(.+?)\/(\d{1,2})\/(\d{1,3})$/.exec(raw);
  if (sliced) {
    const ref = normalizeTitleRef(sliced[1]!, { strict: true });
    if (!ref) return null;
    return { ref, season: Number(sliced[2]), episode: Number(sliced[3]) };
  }
  const epised = /^(.+?)[-_. ]s(\d{1,2})e(\d{1,3})$/i.exec(raw);
  if (epised) {
    const ref = normalizeTitleRef(epised[1]!, { strict: true });
    if (!ref) return null;
    return { ref, season: Number(epised[2]), episode: Number(epised[3]) };
  }
  const ref = normalizeTitleRef(raw, { strict: true });
  return ref ? { ref } : null;
}

/** Whether `/watch/<id>` is a film or a show rather than a live channel. */
export function isTitleRef(id: string): boolean {
  return titleRefParts(id) !== null;
}

/** The embed address, with only the parameters it uses. */
export function vidembedUrl(ref: string, options: VidEmbedOptions = {}): string {
  const parts = titleRefParts(ref);
  const id = parts?.ref ?? ref;
  const type: TitleRef["type"] = /^tt\d{6,}$/i.test(id) || /^tmdb:\d+$/.test(id) ? (options.season ? "tv" : "movie") : "movie";
  const url = new URL(VIDEMBED_BASE);
  url.searchParams.set("type", type);
  url.searchParams.set("id", id);
  if (options.season) url.searchParams.set("season", String(options.season));
  if (options.episode) url.searchParams.set("episode", String(options.episode));
  url.searchParams.set("brand", options.brand ?? "Streamr");
  url.searchParams.set("color", (options.color ?? "#06b6d4").replace(/^#/, ""));
  url.searchParams.set("embed", "1");
  if (options.autoplay) url.searchParams.set("autoplay", "1");
  return url.toString();
}

/**
 * Titles worth offering somebody who has no id to hand.
 *
 * The IMDb ids are the ones the embed's own page prints (Inception is `tt1375666` there) or that a
 * search of its presets gives; the rest are the household names behind them. A wrong id shows the
 * wrong film, so the id is printed beside every name -- checkable at a glance, and replaceable in
 * one field.
 */
export const TITLE_PRESETS: Array<{ name: string; ref: string; kind: "movie" | "tv"; year: number }> = [
  { name: "Inception", ref: "tt1375666", kind: "movie", year: 2010 },
  { name: "Gladiator II", ref: "tt9218128", kind: "movie", year: 2024 },
  { name: "Interstellar", ref: "tt0816692", kind: "movie", year: 2014 },
  { name: "Oppenheimer", ref: "tt15398776", kind: "movie", year: 2023 },
  { name: "Breaking Bad", ref: "tt0903747", kind: "tv", year: 2008 },
  { name: "Stranger Things", ref: "tt4574334", kind: "tv", year: 2016 },
  { name: "House of the Dragon", ref: "tt11198330", kind: "tv", year: 2022 },
  { name: "Severance", ref: "tt11280740", kind: "tv", year: 2022 },
];
