import { createFileRoute } from "@tanstack/react-router";
import { TopNav } from "@/components/tv/TopNav";
import { SEED_RAILS } from "@/lib/vod-catalogue";
import {
  PosterRail,
  useCatalogue,
  useNewReleases,
  useRecentlyViewed,
  useTrending,
  useUpcoming,
} from "@/components/tv/PosterRail";
import { Hero } from "@/components/tv/Hero";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Streamr — TV Home" },
      {
        name: "description",
        content: "Movies, series, anime, drama, fresh releases and your recently viewed titles.",
      },
      { property: "og:title", content: "Streamr — TV Home" },
      {
        property: "og:description",
        content: "Movies, series, anime, drama, fresh releases and your recently viewed titles.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const mostWatched = useTrending("movie");
  const movieCatalogue = useCatalogue("movie");
  const seriesCatalogue = useCatalogue("tv");
  const animeCatalogue = useCatalogue("anime");
  const dramaCatalogue = useCatalogue("drama");
  const newReleases = useNewReleases("movie");
  const newSeries = useNewReleases("tv");
  const upcoming = useUpcoming("movie");
  const upcomingSeries = useUpcoming("tv");
  const recent = useRecentlyViewed();

  const featured =
    mostWatched.items[0] ?? movieCatalogue.rails[0]?.items[0] ?? SEED_RAILS[0]!.items[0]!;
  const latestItems = newReleases.items.length ? newReleases.items : mostWatched.items.slice(0, 20);

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <Hero item={featured} />
      <div className="relative -mt-10 space-y-4">
        {mostWatched.items.length > 0 && (
          <PosterRail
            rail={{ id: "most-watched", label: "Most Watched", items: mostWatched.items }}
          />
        )}
        {latestItems.length > 0 && (
          <PosterRail rail={{ id: "new-releases", label: "New Releases", items: latestItems }} />
        )}
        {newSeries.items.length > 0 && (
          <PosterRail rail={{ id: "new-series", label: "New Series", items: newSeries.items }} />
        )}
        {recent.length > 0 && (
          <PosterRail rail={{ id: "recently-viewed", label: "Recently Viewed", items: recent }} />
        )}
        {movieCatalogue.rails.map((rail) => (
          <PosterRail key={`movie-${rail.id}`} rail={rail} />
        ))}
        {seriesCatalogue.rails.map((rail) => (
          <PosterRail key={`series-${rail.id}`} rail={rail} />
        ))}
        {animeCatalogue.rails.map((rail) => (
          <PosterRail key={`anime-${rail.id}`} rail={rail} />
        ))}
        {dramaCatalogue.rails.map((rail) => (
          <PosterRail key={`drama-${rail.id}`} rail={rail} />
        ))}
        {upcoming.items.length > 0 && (
          <PosterRail rail={{ id: "upcoming", label: "Upcoming Movies", items: upcoming.items }} />
        )}
        {upcomingSeries.items.length > 0 && (
          <PosterRail
            rail={{ id: "upcoming-series", label: "Upcoming Series", items: upcomingSeries.items }}
          />
        )}
      </div>
    </main>
  );
}
