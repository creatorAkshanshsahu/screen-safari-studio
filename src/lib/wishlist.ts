/**
 * My Wishlist — the one button on a film site that everybody presses and nobody expects to work.
 *
 * It is a list of title ids in this browser, nothing more. The rail that shows it reads the same
 * key, so the button and the rail cannot disagree.
 */

const KEY = "streamr.wishlist.v1";

export function readWishlist(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

export function inWishlist(id: string): boolean {
  return readWishlist().includes(id);
}

/** Adds or removes, and returns the new state so the button can say it without re-reading. */
export function toggleWishlist(id: string): boolean {
  const current = readWishlist();
  const next = current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // A full store loses a list, not a film.
  }
  return next.includes(id);
}
