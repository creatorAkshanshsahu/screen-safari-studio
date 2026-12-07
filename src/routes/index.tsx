import { createFileRoute } from "@tanstack/react-router";
import { TopNav } from "@/components/tv/TopNav";
import { GENRES, SEED_RAILS, type CatalogueKind } from "@/lib/vod-catalogue";
import { useState } from "react";
import { Chips } from "@/components/tv/Chips";
import { ChannelRail } from "@/components/tv/ChannelRail";
import { PlatformBrowse } from "@/components/tv/PlatformBrowse";
import { PosterRail, useCatalogue, useTrending, useUpcoming } from "@/components/tv/PosterRail";
import { Hero } from "@/components/tv/Hero";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Streamr — TV Home" },
      { name: "description", content: "Streaming TV app home with movies, series and live channels." },
      { property: "og:title", content: "Streamr — TV Home" },
      { property: "og:description", content: "Streaming TV app home with movies, series and live channels." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const [kind, setKind] = useState<CatalogueKind>("movie");
  const [genre, setGenre] = useState("all");
  const trending = useTrending(kind);
  const { rails } = useCatalogue(kind);
  const upcoming = useUpcoming(kind);

  // The featured film is the first thing the catalogue knows about; the bundle's list stands in
  // until the catalogue answers, so the page is never a blank screen with a logo on it.
  const featured = trending.items[0] ?? rails[0]?.items[0] ?? SEED_RAILS[0]?.items[0];
  const shown = genre === "all" ? rails : rails.filter((rail) => rail.id === genre);

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      {featured && <Hero item={featured} />}
      <div className="relative -mt-10 space-y-4">
        <Chips label="Content category" value={kind} onChange={setKind} options={[{ value: "movie", label: "Movies" }, { value: "tv", label: "Series" }]} />
        <Chips label="Genre" value={genre} onChange={setGenre} options={[{ value: "all", label: "All genres" }, ...GENRES.map((entry) => ({ value: entry.id, label: entry.label }))]} />
        <PlatformBrowse kind={kind} />
        {trending.items.length > 0 && (
          <PosterRail rail={{ id: "trending", label: "Trending Now", items: trending.items }} />
        )}
        {shown.map((rail) => (
          <PosterRail key={rail.id} rail={rail} />
        ))}
        <ChannelRail />
        {upcoming.items.length > 0 && (
          <PosterRail rail={{ id: "upcoming", label: "Coming Soon", items: upcoming.items }} />
        )}
      </div>
    </main>
  );
}
