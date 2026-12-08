import type { CatalogueTitle } from "@/lib/vod-catalogue";

const KEY = "streamr.recent.v1";
const LIMIT = 20;
export const RECENTLY_VIEWED_EVENT = "streamr:recently-viewed";

export function readRecentlyViewed(): CatalogueTitle[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is CatalogueTitle =>
        Boolean(
          item &&
          typeof item === "object" &&
          typeof (item as CatalogueTitle).id === "string" &&
          typeof (item as CatalogueTitle).name === "string",
        ),
      )
      .slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function rememberRecentlyViewed(item: CatalogueTitle): CatalogueTitle[] {
  const next = [item, ...readRecentlyViewed().filter((entry) => entry.id !== item.id)].slice(
    0,
    LIMIT,
  );
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RECENTLY_VIEWED_EVENT));
  } catch {
    /* optional history */
  }
  return next;
}
