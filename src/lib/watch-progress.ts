/**
 * Where you got to.
 *
 * TGVID X posts playback events to the page framing it (`TGFLIX_EVENT`, documented: `timeupdate`,
 * `pause`, `ended`…), so this app can keep the position itself and reopen the embed at `?t=`. That is
 * the difference between a "Continue Watching" rail and a picture of one.
 *
 * Kept per title *and per episode*: resuming season 2 while season 1's position is remembered is the
 * behaviour everybody expects and nobody notices until it is wrong.
 */

export interface WatchProgress {
  seconds: number;
  duration: number;
  at: number;
}

const PREFIX = "streamr.watch.v1.";

export function progressKey(ref: string, season?: number | null, episode?: number | null): string {
  return `${PREFIX}${ref}${season ? `:s${season}e${episode ?? 1}` : ""}`;
}

export function readProgress(ref: string, season?: number | null, episode?: number | null): WatchProgress | null {
  try {
    const raw = window.localStorage.getItem(progressKey(ref, season, episode));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WatchProgress>;
    if (typeof parsed.seconds !== "number" || !Number.isFinite(parsed.seconds)) return null;
    return { seconds: parsed.seconds, duration: parsed.duration ?? 0, at: parsed.at ?? 0 };
  } catch {
    return null;
  }
}

export function writeProgress(
  ref: string,
  seconds: number,
  duration: number,
  season?: number | null,
  episode?: number | null,
): void {
  try {
    window.localStorage.setItem(
      progressKey(ref, season, episode),
      JSON.stringify({ seconds: Math.floor(seconds), duration: Math.floor(duration || 0), at: Date.now() }),
    );
  } catch {
    // A full store costs a resume point, not the playback.
  }
}

export function clearProgress(ref: string, season?: number | null, episode?: number | null): void {
  try {
    window.localStorage.removeItem(progressKey(ref, season, episode));
  } catch {
    // Nothing to clear.
  }
}

/**
 * One message handler for a framed player.
 *
 * It accepts the documented event shape and nothing else: a frame can post whatever it likes, and
 * this handler writes to storage, so it checks the type and ignores `NaN`.
 */
export function handlePlayerMessage(
  data: unknown,
  write: (ref: string, seconds: number, duration: number, season?: number | null, episode?: number | null) => void,
): void {
  if (!data || typeof data !== "object") return;
  const event = data as Record<string, unknown>;
  if (event["type"] !== "TGFLIX_EVENT") return;
  const kind = event["event"];
  if (kind !== "timeupdate" && kind !== "pause" && kind !== "ended") return;
  const ref = typeof event["tmdbId"] === "number" || typeof event["tmdbId"] === "string" ? `tmdb:${event["tmdbId"]}` : null;
  const seconds = Number(event["currentTime"]);
  const duration = Number(event["duration"]);
  if (!ref || !Number.isFinite(seconds) || seconds < 0) return;
  write(ref, seconds, Number.isFinite(duration) ? duration : 0, null, null);
}
