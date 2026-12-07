import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { Chips } from "@/components/tv/Chips";
import { PosterGrid, useUpcoming } from "@/components/tv/PosterRail";
import { TopNav } from "@/components/tv/TopNav";

export const Route = createFileRoute("/upcoming")({
  head: () => ({
    meta: [
      { title: "Coming Soon — Streamr" },
      { name: "description", content: "Films and shows on the way." },
      { property: "og:title", content: "Coming Soon — Streamr" },
      { property: "og:description", content: "Films and shows on the way." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UpcomingPage,
});

function UpcomingPage() {
  const [kind, setKind] = useState<"movie" | "tv">("movie");
  const { items, source } = useUpcoming(kind);

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <div className="h-20 md:h-28" />
      <header className="px-4 md:px-12">
        <h1 className="font-display text-2xl font-black md:text-4xl">Coming Soon</h1>
        <p className="mt-1 text-xs text-muted-foreground md:text-sm">
          {source === "loading" ? "Reading the calendar…" : `${items.length} titles with a date`}
        </p>
      </header>
      <Chips
        label="What is coming"
        value={kind}
        onChange={setKind}
        options={[
          { value: "movie", label: "Films" },
          { value: "tv", label: "Shows" },
        ]}
      />
      {items.length > 0 && <PosterGrid items={items} />}
    </main>
  );
}
