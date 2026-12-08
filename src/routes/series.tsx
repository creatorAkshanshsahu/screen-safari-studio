import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Chips } from "@/components/tv/Chips";
import { Hero } from "@/components/tv/Hero";
import {
  EmptyRail,
  PosterRail,
  useCatalogue,
  useNewReleases,
  useTrending,
  useUpcoming,
} from "@/components/tv/PosterRail";
import { TopNav } from "@/components/tv/TopNav";
import { GENRES } from "@/lib/vod-catalogue";

export const Route = createFileRoute("/series")({
  head: () => ({
    meta: [
      { title: "Series — Streamr" },
      { name: "description", content: "Shows by category, with season and episode pickers." },
      { property: "og:title", content: "Series — Streamr" },
      {
        property: "og:description",
        content: "Shows by category, with season and episode pickers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Series,
});

function Series() {
  const trending = useTrending("tv");
  const newReleases = useNewReleases("tv");
  const upcoming = useUpcoming("tv");
  const { rails } = useCatalogue("tv");
  const [genre, setGenre] = useState("all");

  const featured = trending.items[0] ?? rails[0]?.items[0];
  const shown = genre === "all" ? rails : rails.filter((rail) => rail.id === genre);

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      {featured ? <Hero item={featured} /> : <div className="h-24 md:h-32" />}
      <div className={featured ? "relative -mt-10 space-y-4" : "space-y-4"}>
        <Chips
          label="Genre"
          value={genre}
          onChange={setGenre}
          options={[
            { value: "all", label: "All" },
            ...GENRES.map((g) => ({ value: g.id, label: g.label })),
          ]}
        />
        {genre === "all" && trending.items.length > 0 && (
          <PosterRail
            rail={{ id: "trending-tv", label: "Most Watched Shows", items: trending.items }}
          />
        )}
        {genre === "all" &&
          (newReleases.items.length > 0 ? (
            <PosterRail
              rail={{ id: "new-series", label: "New Series", items: newReleases.items }}
            />
          ) : (
            <EmptyRail
              label="New Releases"
              message="No recent series release dates are available right now."
            />
          ))}
        {genre === "all" &&
          (upcoming.items.length > 0 ? (
            <PosterRail
              rail={{ id: "upcoming-series", label: "Upcoming", items: upcoming.items }}
            />
          ) : (
            <EmptyRail
              label="Upcoming"
              message="No upcoming series release dates are available right now."
            />
          ))}
        {shown.map((rail) => (
          <PosterRail key={rail.id} rail={rail} />
        ))}
        {shown.length === 0 && trending.items.length === 0 && (
          <p className="px-4 text-sm text-muted-foreground md:px-12">
            The show catalogue has not answered yet. Search a name above — shows play the same way
            films do, with a season and an episode.
          </p>
        )}
      </div>
    </main>
  );
}
