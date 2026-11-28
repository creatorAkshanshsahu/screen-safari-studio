import { createFileRoute } from "@tanstack/react-router";
import { TopNav } from "@/components/tv/TopNav";
import { Hero, Rail } from "@/components/tv/Rails";
import { titles } from "@/lib/catalog";
import { TitleLookup } from "@/components/tv/TitleLookup";

export const Route = createFileRoute("/movies")({
  head: () => ({
    meta: [
      { title: "Movies — Streamr" },
      { name: "description", content: "Browse films on Streamr." },
      { property: "og:title", content: "Movies — Streamr" },
      { property: "og:description", content: "Browse films on Streamr." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => {
    const m = titles.filter((t) => t.kind === "movie");
    return (
      <main className="min-h-screen pb-16">
        <TopNav />
        <Hero />
        <TitleLookup kind="movie" />
        <div className="-mt-10 relative space-y-6">
          <Rail label="Blockbusters" items={m} wide />
          <Rail label="More films" items={[...m].reverse()} />
        </div>
      </main>
    );
  },
});
