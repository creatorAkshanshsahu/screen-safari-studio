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
import { GENRES, SEED_RAILS } from "@/lib/vod-catalogue";

export const Route = createFileRoute("/movies")({
  head: () => ({
    meta: [
      { title: "Movies — Streamr" },
      { name: "description", content: "Films by category, playing on two servers, Hindi first." },
      { property: "og:title", content: "Movies — Streamr" },
      {
        property: "og:description",
        content: "Films by category, playing on two servers, Hindi first.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Movies,
});

function Movies() {
  const trending = useTrending("movie");
  const newReleases = useNewReleases("movie");
  const upcoming = useUpcoming("movie");
  const { rails, source } = useCatalogue("movie");
  const [genre, setGenre] = useState("all");

  const featured = trending.items[0] ?? rails[0]?.items[0] ?? SEED_RAILS[0]!.items[0]!;
  // Choosing a genre scrolls the page down to that rail rather than replacing the page with it: the
  // rest of the guide is still the answer to "what else is there".
  const shown = genre === "all" ? rails : rails.filter((rail) => rail.id === genre);

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <Hero item={featured} />
      <div className="relative -mt-10 space-y-4">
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
          <PosterRail rail={{ id: "trending", label: "Most Watched", items: trending.items }} />
        )}
        {genre === "all" && newReleases.items.length > 0 && (
          <PosterRail
            rail={{ id: "new-releases", label: "New Releases", items: newReleases.items }}
          />
        )}
        {genre === "all" &&
          (upcoming.items.length > 0 ? (
            <PosterRail rail={{ id: "upcoming", label: "Upcoming", items: upcoming.items }} />
          ) : (
            <EmptyRail
              label="Upcoming"
              message="No upcoming movie release dates are available right now."
            />
          ))}
        {shown.map((rail) => (
          <PosterRail key={rail.id} rail={rail} />
        ))}
        {shown.length === 0 && (
          <p className="px-4 text-sm text-muted-foreground md:px-12">
            That category has not answered yet.{" "}
            {source === "bundle" ? "The rest of the guide is below." : ""}
          </p>
        )}
      </div>
    </main>
  );
}
