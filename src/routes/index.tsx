import { createFileRoute } from "@tanstack/react-router";
import { TopNav } from "@/components/tv/TopNav";
import { SEED_RAILS } from "@/lib/vod-catalogue";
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
  const trending = useTrending("movie");
  const { rails } = useCatalogue("movie");
  const upcoming = useUpcoming("movie");

  // The featured film is the first thing the catalogue knows about; the bundle's list stands in
  // until the catalogue answers, so the page is never a blank screen with a logo on it.
  const featured = trending.items[0] ?? rails[0]?.items[0] ?? SEED_RAILS[0]!.items[0]!;

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <Hero item={featured} />
      <div className="relative -mt-10 space-y-4">
        {trending.items.length > 0 && (
          <PosterRail rail={{ id: "trending", label: "Trending Now", items: trending.items }} />
        )}
        {rails.map((rail) => (
          <PosterRail key={rail.id} rail={rail} />
        ))}
        {upcoming.items.length > 0 && (
          <PosterRail rail={{ id: "upcoming", label: "Coming Soon", items: upcoming.items }} />
        )}
      </div>
    </main>
  );
}
