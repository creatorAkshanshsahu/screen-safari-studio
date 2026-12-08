import { createFileRoute } from "@tanstack/react-router";
import { TopNav } from "@/components/tv/TopNav";
import { PosterGrid, useSearch } from "@/components/tv/PosterRail";

/**
 * Search by title name. The same-origin API combines name suggestions and TV metadata with bundled
 * titles, so the page stays useful when an external catalogue is temporarily unreachable.
 */
export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>): { q: string } => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Search — Streamr" },
      { name: "description", content: "Search films and shows by name." },
      { property: "og:title", content: "Search — Streamr" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const { items, source } = useSearch(q);

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <div className="h-20 md:h-28" />
      <header className="px-4 md:px-12">
        <h1 className="font-display text-2xl font-black md:text-4xl">
          {q ? `Results for “${q}”` : "Search"}
        </h1>
        <p className="mt-1 text-xs text-muted-foreground md:text-sm">
          {source === "loading"
            ? "Searching…"
            : items.length > 0
              ? `${items.length} titles`
              : q
                ? "Nothing in the catalogue by that name. Try fewer words."
                : "Type a name in the search field above."}
        </p>
      </header>
      {items.length > 0 && <PosterGrid items={items} />}
    </main>
  );
}
