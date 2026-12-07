import { SEED_RAILS, type CatalogueTitle } from "@/lib/vod-catalogue";

const KEY = "streamr.title-display.v1";

export function rememberTitle(item: CatalogueTitle): void {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<string, CatalogueTitle>;
    const entries = Object.entries(stored).slice(-99);
    sessionStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(entries), [item.id]: item }));
  } catch { /* Display metadata is optional, never required for playback. */ }
}

export function recalledTitle(id: string): CatalogueTitle | null {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Record<string, CatalogueTitle>;
    if (stored[id]?.name) return stored[id] ?? null;
  } catch { /* Use the bundled catalogue when storage is unavailable. */ }
  return SEED_RAILS.flatMap((rail) => rail.items).find((item) => item.id === id) ?? null;
}

export function serialTitle(id: string): string {
  return id.replace(/^(anime|drama):/, "").replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}