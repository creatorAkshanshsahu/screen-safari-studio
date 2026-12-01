import { createFileRoute } from "@tanstack/react-router";
import { TopNav } from "@/components/tv/TopNav";
import { Hero } from "@/components/tv/Rails";
import { PosterRail, useCatalogue } from "@/components/tv/PosterRail";
import { ChannelRail } from "@/components/tv/ChannelRail";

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
  const { rails, source } = useCatalogue("movie");
  const featured = rails[0]?.items[0];

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <Hero
        {...(featured ? { title: featured.name, id: featured.id, poster: featured.poster } : {})}
      />
      <div className="relative -mt-10 space-y-6">
        <ChannelRail />
        {rails.map((rail) => (
          <PosterRail key={rail.id} rail={rail} />
        ))}
        <p className="px-4 text-[11px] text-muted-foreground md:px-12">
          {source === "tmdb"
            ? "Films by category, from the catalogue — play any poster."
            : "Films by category, from this app's own list; the catalogue refreshes when it answers."}
        </p>
      </div>
    </main>
  );
}
