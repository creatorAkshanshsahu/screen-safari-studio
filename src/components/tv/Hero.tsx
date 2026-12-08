import { Link } from "@tanstack/react-router";
import { Check, Play, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { pathId, type CatalogueTitle } from "@/lib/vod-catalogue";
import { inWishlist, toggleWishlist } from "@/lib/wishlist";
import { rememberRecentlyViewed } from "@/lib/recently-viewed";

/**
 * The top of the page: one film, big, with the two buttons that matter.
 *
 * A poster is the only picture a catalogue page can give us, so it is used the way a streaming site
 * uses a backdrop — blurred and cropped behind a gradient — rather than stretched into a wall.
 * Nothing on this panel is a decoration: *Play Now* opens the film, *My Wishlist* remembers it, and
 * the badge tells you what kind of thing you are about to watch and on how many servers.
 */
export function Hero({ item }: { item: CatalogueTitle }) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(inWishlist(item.id));
  }, [item.id]);

  return (
    <section className="relative min-h-[62vh] w-full overflow-hidden md:min-h-[76vh]">
      {item.backdrop || item.poster ? (
        <>
          <img
            src={item.backdrop ?? item.poster}
            alt=""
            className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"
          />
          <img
            src={item.backdrop ?? item.poster}
            alt=""
            className="absolute inset-y-0 right-0 h-full w-auto max-w-[55%] object-cover opacity-70 md:max-w-[45%]"
            style={{
              maskImage: "linear-gradient(to left, black 55%, transparent)",
              WebkitMaskImage: "linear-gradient(to left, black 55%, transparent)",
            }}
          />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-secondary to-scrim" />
      )}
      <div className="bg-hero-scrim absolute inset-0" />

      <div className="relative flex min-h-[62vh] max-w-3xl flex-col justify-end gap-3 px-4 pb-14 pt-28 md:min-h-[76vh] md:gap-4 md:px-12 md:pb-20">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
          <span>Featured</span>
          {item.kind !== "movie" && (
            <span className="rounded bg-secondary px-1.5 py-0.5 text-foreground">{item.kind}</span>
          )}
        </div>
        <h1 className="font-display text-3xl font-black leading-none md:text-6xl">{item.name}</h1>
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground md:text-sm">
          {item.year && <span>{item.year}</span>}
          {item.rating !== undefined && <span>★ {item.rating.toFixed(1)}</span>}
          {item.genres?.slice(0, 3).map((genre) => (
            <span key={genre}>{genre}</span>
          ))}
        </p>
        {item.overview && (
          <p className="max-w-2xl text-sm leading-relaxed text-foreground/80 md:text-base">
            {item.overview}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <Link
            to="/watch/$id"
            params={{ id: pathId(item.id) }}
            search={{ title: item.name, kind: item.kind }}
            className="tv-focus inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground md:text-base"
            onClick={() => rememberRecentlyViewed(item)}
          >
            <Play className="size-5 fill-current" /> Play Now
          </Link>
          <button
            type="button"
            onClick={() => setSaved(toggleWishlist(item.id))}
            aria-pressed={saved}
            className="tv-focus glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold md:text-base"
          >
            {saved ? <Check className="size-5" /> : <Plus className="size-5" />}
            {saved ? "In My Wishlist" : "My Wishlist"}
          </button>
        </div>
      </div>
    </section>
  );
}
