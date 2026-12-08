import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { poster } from "@/lib/catalog";
import {
  SEED_RAILS,
  pathId,
  type CatalogueKind,
  type CatalogueRail,
  type CatalogueTitle,
} from "@/lib/vod-catalogue";
import {
  RECENTLY_VIEWED_EVENT,
  readRecentlyViewed,
  rememberRecentlyViewed,
} from "@/lib/recently-viewed";

/**
 * The catalogue, as a wall of posters.
 *
 * A card is a link to `/watch/tmdb:<id>` — the address that plays — so the home page is a set of
 * doors rather than a set of pictures. Posters come from TMDB's image host; a card with no picture
 * falls back to the brand gradient rather than to a broken box.
 */
export function EmptyRail({ label, message }: { label: string; message: string }) {
  return (
    <section className="space-y-2 px-4 md:px-12" aria-label={label}>
      <h2 className="text-lg font-semibold md:text-2xl">{label}</h2>
      <p className="text-sm text-muted-foreground">{message}</p>
    </section>
  );
}

export function PosterRail({ rail }: { rail: CatalogueRail }) {
  return (
    <section className="space-y-3" data-testid={`rail-${rail.id}`}>
      <h2 className="px-4 text-lg font-semibold md:px-12 md:text-2xl">
        {rail.label}
        <span className="ml-2 text-xs font-normal text-muted-foreground">{rail.items.length}</span>
      </h2>
      <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 py-4 md:gap-5 md:px-12">
        {rail.items.map((item) => (
          <Link
            key={item.id}
            to="/watch/$id"
            params={{ id: pathId(item.id) }}
            search={{ title: item.name, kind: item.kind }}
            className="tv-focus group relative aspect-[2/3] w-32 shrink-0 overflow-hidden rounded-xl bg-secondary md:w-44"
            data-testid="catalogue-card"
            onClick={() => rememberRecentlyViewed(item)}
          >
            {item.poster ? (
              <img
                src={item.poster}
                alt={item.name}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105"
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{ background: poster(item.name.length * 7) }}
              />
            )}
            <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-scrim/95 via-scrim/20 to-transparent p-2.5">
              <span className="font-display text-xs font-bold leading-tight md:text-sm">
                {item.name}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {[
                  item.year,
                  item.kind === "tv"
                    ? "Series"
                    : item.kind === "anime"
                      ? "Anime"
                      : item.kind === "drama"
                        ? "Drama"
                        : "Film",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** The same card, in a grid — search results, upcoming, a filtered list. */
export function PosterGrid({ items }: { items: CatalogueTitle[] }) {
  return (
    <div
      className="grid grid-cols-3 gap-3 px-4 py-4 sm:grid-cols-4 md:grid-cols-6 md:gap-4 md:px-12"
      data-testid="catalogue-grid"
    >
      {items.map((item) => (
        <Link
          key={item.id}
          to="/watch/$id"
          params={{ id: pathId(item.id) }}
          search={{ title: item.name, kind: item.kind }}
          className="tv-focus group relative aspect-[2/3] overflow-hidden rounded-xl bg-secondary"
          data-testid="catalogue-card"
          onClick={() => rememberRecentlyViewed(item)}
        >
          {item.poster ? (
            <img
              src={item.poster}
              alt={item.name}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{ background: poster(item.name.length * 7) }}
            />
          )}
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-scrim/95 via-scrim/20 to-transparent p-2">
            <span className="font-display text-[11px] font-bold leading-tight md:text-sm">
              {item.name}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {[
                item.year,
                item.kind === "tv"
                  ? "Series"
                  : item.kind === "anime"
                    ? "Anime"
                    : item.kind === "drama"
                      ? "Drama"
                      : "Film",
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

export interface CatalogueState {
  rails: CatalogueRail[];
  source: string;
}

/**
 * The rails for a kind. Renders the bundle's list immediately and replaces it when the server
 * answers, so the page has pictures at every moment instead of a spinner that lasts a second.
 */
export function useCatalogue(kind: CatalogueKind): CatalogueState {
  const [state, setState] = useState<CatalogueState>({
    rails: kind === "movie" ? SEED_RAILS : [],
    source: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/vod/catalogue?kind=${kind}`, { cache: "no-store" });
        const body = (await response.json()) as { rails?: CatalogueRail[]; source?: string };
        if (cancelled || !body.rails || body.rails.length === 0) return;
        setState({ rails: body.rails, source: body.source ?? "none" });
      } catch {
        // The bundle's rails are already on screen; a failed refresh changes nothing.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kind]);

  return state;
}

export interface TitlesState {
  items: CatalogueTitle[];
  source: string;
}

async function readTitles(
  path: string,
): Promise<{ items: CatalogueTitle[]; source: TitlesState["source"] }> {
  const response = await fetch(path, { cache: "no-store" });
  const body = (await response.json()) as { items?: CatalogueTitle[]; source?: string };
  return {
    items: Array.isArray(body.items) ? body.items : [],
    source: body.source ?? "none",
  };
}

/** Trending, coming soon, and search — each one an endpoint, each one never throwing at the page. */
function useTitles(path: string | null): TitlesState {
  const [state, setState] = useState<TitlesState>({ items: [], source: "loading" });
  useEffect(() => {
    if (!path) {
      setState({ items: [], source: "none" });
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const answer = await readTitles(path);
        if (!cancelled) setState(answer);
      } catch {
        if (!cancelled) setState({ items: [], source: "none" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [path]);
  return state;
}

export function useTrending(kind: CatalogueKind): TitlesState {
  return useTitles(`/api/vod/trending?kind=${kind}`);
}

export function useUpcoming(kind: CatalogueKind): TitlesState {
  return useTitles(`/api/vod/upcoming?kind=${kind}`);
}

export function useNewReleases(kind: CatalogueKind): TitlesState {
  return useTitles(`/api/vod/new-releases?kind=${kind}`);
}

export function useRecentlyViewed(): CatalogueTitle[] {
  const [items, setItems] = useState<CatalogueTitle[]>([]);
  useEffect(() => {
    setItems(readRecentlyViewed());
    const refresh = () => setItems(readRecentlyViewed());
    window.addEventListener("storage", refresh);
    window.addEventListener(RECENTLY_VIEWED_EVENT, refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener(RECENTLY_VIEWED_EVENT, refresh);
    };
  }, []);
  return items;
}

export function useSearch(query: string): TitlesState {
  const trimmed = query.trim();
  return useTitles(trimmed.length >= 2 ? `/api/vod/search?q=${encodeURIComponent(trimmed)}` : null);
}
