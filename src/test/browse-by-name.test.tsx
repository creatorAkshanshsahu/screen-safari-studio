import { RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NavSearch } from "@/components/tv/NavSearch";
import { searchUrl } from "@/lib/vod-catalogue";
import { Route as SearchRoute } from "@/routes/search";

const SearchPage = SearchRoute.options.component as () => React.ReactElement;

/**
 * "the search bar shows name and movies id — we don't want that."
 *
 * Fair: nobody wants to read `tt1375666` or `tmdb:1726`, and nobody knows one to type. Searching is
 * by **name**, and the id lives in the address bar where the player needs it and nowhere else.
 */

const RESULTS = {
  ok: true,
  query: "one piece",
  source: "tmdb",
  items: [
    { id: "tmdb:111110", name: "One Piece", year: 2023, poster: "https://media.themoviedb.org/t/p/w500/op.jpg", kind: "tv" },
    { id: "tmdb:999001", name: "One Piece Film: Red", year: 2022, poster: "https://media.themoviedb.org/t/p/w500/opr.jpg", kind: "movie" },
  ],
};

function renderSearch(q: string) {
  const rootRoute = createRootRoute();
  const search = createRoute({
    getParentRoute: () => rootRoute,
    path: "/search",
    validateSearch: (input: Record<string, unknown>) => ({ q: typeof input["q"] === "string" ? input["q"] : "" }),
    // The real page, rendered where the real page renders.
    component: SearchPage,
  });
  const router = createRouter({ routeTree: rootRoute.addChildren([search]), history: createMemoryHistory({ initialEntries: [`/search?q=${encodeURIComponent(q)}`] }) });
  render(<RouterProvider router={router as never} />);
  return router;
}

function renderNav() {
  const rootRoute = createRootRoute();
  const search = createRoute({
    getParentRoute: () => rootRoute,
    path: "/search",
    validateSearch: (input: Record<string, unknown>) => ({ q: typeof input["q"] === "string" ? input["q"] : "" }),
    component: () => null,
  });
  const home = createRoute({ getParentRoute: () => rootRoute, path: "/", component: () => <NavSearch /> });
  const router = createRouter({
    routeTree: rootRoute.addChildren([home, search]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(<RouterProvider router={router as never} />);
  return router;
}

beforeEach(() => {
  vi.unstubAllGlobals();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(RESULTS), { status: 200, headers: { "content-type": "application/json" } })),
  );
});

describe("searching", () => {
  it("asks TMDB's search page by name, on our server, with no key", () => {
    const url = new URL(searchUrl("one piece"));
    expect(url.pathname).toBe("/search");
    expect(url.searchParams.get("query")).toBe("one piece");
    expect(url.toString()).not.toContain("api_key");
  });

  it("shows titles by name and year, never by id", async () => {
    renderSearch("one piece");
    await waitFor(() => expect(screen.getByText("One Piece Film: Red")).toBeTruthy());
    const shown = document.body.textContent ?? "";
    // No id anywhere a person can read it.
    expect(shown).not.toMatch(/tmdb:\d/);
    expect(shown).not.toMatch(/tt\d{6,}/);
    expect(shown).toContain("2022");
  });

  it("takes a name from the nav and opens the results", async () => {
    const router = renderNav();
    fireEvent.click(await screen.findByRole("button", { name: "Search films and shows" }));
    fireEvent.change(screen.getByLabelText("Search by name"), { target: { value: "one piece" } });
    fireEvent.submit(screen.getByLabelText("Search by name"));
    await waitFor(() => expect(router.state.location.pathname).toBe("/search"));
    expect(router.state.location.search).toMatchObject({ q: "one piece" });
  });

  it("says what to do when a name finds nothing", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ items: [], source: "none" }), { status: 200 })));
    renderSearch("zzzzzz");
    await waitFor(() => expect(screen.getByText(/Nothing in the catalogue by that name/)).toBeTruthy());
  });
});
