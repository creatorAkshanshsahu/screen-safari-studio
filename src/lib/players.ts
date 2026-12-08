/** Playback address builders for the documented AutoEmbed movie, TV, anime and drama routes. */

export type PlayerId = "server1" | "server2";
export interface PlayerServer {
  id: PlayerId;
  label: string;
  note: string;
  takesTmdb: boolean;
  takesImdb: boolean;
}

export const PLAYERS: PlayerServer[] = [
  { id: "server1", label: "Server 1", note: "", takesTmdb: true, takesImdb: true },
  { id: "server2", label: "Server 2", note: "", takesTmdb: true, takesImdb: true },
];

export type LangCode = "hi" | "eng" | "tam" | "tel" | "jap";
export const LANGUAGES: Array<{ code: LangCode; label: string }> = [
  { code: "hi", label: "Hindi" },
  { code: "eng", label: "English" },
  { code: "tam", label: "Tamil" },
  { code: "tel", label: "Telugu" },
  { code: "jap", label: "Japanese" },
];
export const DEFAULT_LANGUAGE: LangCode = "hi";
const LANG_KEY = "streamr.lang.v1";

export function readLanguage(): LangCode {
  try {
    const raw = window.localStorage.getItem(LANG_KEY);
    if (raw && LANGUAGES.some((l) => l.code === raw)) return raw as LangCode;
  } catch {
    /* storage can be disabled */
  }
  return DEFAULT_LANGUAGE;
}
export function writeLanguage(lang: LangCode): void {
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* optional preference */
  }
}

export function tmdbIdOf(ref: string): string | null {
  const match = /^tmdb[-:](\d{1,9})$/i.exec(ref.trim());
  if (match) return match[1]!;
  return /^\d{1,9}$/.test(ref.trim()) ? ref.trim() : null;
}

export type PlaybackOptions = {
  season?: number | undefined;
  episode?: number | undefined;
  lang?: LangCode | undefined;
  startAt?: number | undefined;
  color?: string | undefined;
};

function specialRef(ref: string): { kind: "anime" | "drama"; slug: string } | null {
  const match = /^(anime|drama):([a-z0-9]+(?:-[a-z0-9]+)*)$/i.exec(ref.trim());
  return match
    ? { kind: match[1]!.toLowerCase() as "anime" | "drama", slug: match[2]!.toLowerCase() }
    : null;
}

export function slugifyTitle(value: string): string {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function autoEmbedUrl(
  ref: string,
  options: PlaybackOptions = {},
  server: PlayerId = "server1",
): string | null {
  const tmdb = tmdbIdOf(ref);
  const imdb = /^tt\d{6,}$/i.test(ref.trim()) ? ref.trim().toLowerCase() : null;
  const id = tmdb ?? imdb;
  if (!id) return null;
  const root = "https://player.autoembed.app/embed";
  const path = options.season
    ? `${root}/tv/${encodeURIComponent(id)}/${options.season}/${options.episode ?? 1}`
    : `${root}/movie/${encodeURIComponent(id)}`;
  const url = new URL(path);
  url.searchParams.set("server", server === "server1" ? "1" : "2");
  return url.toString();
}

export function titleSlugEmbedUrl(
  ref: string,
  options: PlaybackOptions = {},
  server: PlayerId = "server1",
): string | null {
  const special = specialRef(ref);
  if (!special) return null;
  const host = special.kind === "anime" ? "anime.autoembed.cc" : "drama.autoembed.cc";
  const episode = Math.max(1, Math.floor(options.episode ?? 1));
  const url = new URL(`https://${host}/embed/${special.slug}-episode-${episode}`);
  if (special.kind === "drama") url.searchParams.set("server", server === "server1" ? "3" : "4");
  else if (server === "server2") url.searchParams.set("server", "2");
  return url.toString();
}

export function availablePlayers(ref: string): PlayerId[] {
  if (specialRef(ref)) return ["server1", "server2"];
  return tmdbIdOf(ref) || /^tt\d{6,}$/i.test(ref.trim()) ? ["server1", "server2"] : [];
}

export function resolvePlayer(ref: string, preferred?: PlayerId | null): PlayerId | null {
  const available = availablePlayers(ref);
  return preferred && available.includes(preferred) ? preferred : (available[0] ?? null);
}

export function playerUrl(
  ref: string,
  player: PlayerId,
  options: PlaybackOptions = {},
): string | null {
  if (!availablePlayers(ref).includes(player)) return null;
  return titleSlugEmbedUrl(ref, options, player) ?? autoEmbedUrl(ref, options, player);
}

export function playerNote(_player: PlayerId): string {
  return "Playback server";
}
