import { createFileRoute } from "@tanstack/react-router";
import { TopNav } from "@/components/tv/TopNav";
import { PosterRail, useCatalogue } from "@/components/tv/PosterRail";
import { TitleLookup } from "@/components/tv/TitleLookup";

export const Route = createFileRoute("/movies")({
  head: () => ({
    meta: [
      { title: "Movies — Streamr" },
      { name: "description", content: "Films by category, playing on two servers, Hindi first." },
      { property: "og:title", content: "Movies — Streamr" },
      { property: "og:description", content: "Films by category, playing on two servers, Hindi first." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Movies,
});

function Movies() {
  const { rails, source } = useCatalogue("movie");
  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <div className="h-16 md:h-24" />
      <TitleLookup kind="movie" />
      <div className="space-y-6">
        {rails.map((rail) => (
          <PosterRail key={rail.id} rail={rail} />
        ))}
      </div>
      <p className="px-4 pt-4 text-[11px] text-muted-foreground md:px-12">
        {source === "tmdb"
          ? "Films by category, from the catalogue."
          : "Films by category, from this app's own list; the catalogue refreshes when it answers."}
      </p>
    </main>
  );
}
