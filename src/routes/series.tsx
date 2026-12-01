import { createFileRoute } from "@tanstack/react-router";
import { TopNav } from "@/components/tv/TopNav";
import { PosterRail, useCatalogue } from "@/components/tv/PosterRail";
import { TitleLookup } from "@/components/tv/TitleLookup";

export const Route = createFileRoute("/series")({
  head: () => ({
    meta: [
      { title: "Series — Streamr" },
      { name: "description", content: "Shows by category, with season and episode pickers." },
      { property: "og:title", content: "Series — Streamr" },
      { property: "og:description", content: "Shows by category, with season and episode pickers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Series,
});

function Series() {
  const { rails } = useCatalogue("tv");
  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <div className="h-16 md:h-24" />
      <TitleLookup kind="tv" />
      {rails.length === 0 ? (
        <p className="mx-4 rounded-2xl border border-border p-4 text-sm text-muted-foreground md:mx-12">
          The show catalogue has not answered yet. Paste a TMDB id above — a show plays the same way a
          film does, with a season and an episode.
        </p>
      ) : (
        <div className="space-y-6">
          {rails.map((rail) => (
            <PosterRail key={rail.id} rail={rail} />
          ))}
        </div>
      )}
    </main>
  );
}
