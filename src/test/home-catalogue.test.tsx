import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import { FramedTitle } from "@/routes/watch.$id";
import { PosterRail, useCatalogue } from "@/components/tv/PosterRail";
import { SEED_RAILS } from "@/lib/vod-catalogue";

/**
 * "our home page should start showing movies by categories and all."
 *
 * The home page is a wall of posters, one rail per genre, every card a door: `/watch/tmdb:<id>`.
 * The catalogue is replaced by the server's answer when it arrives, and the bundle's own rails stand
 * in until then or forever if it never does.
 */

vi.mock("@/components/tv/LiveVideoSurface", () => ({ LiveVideoSurface: () => <video /> }));

const API = {
  source: "tmdb",
  rails: [
    {
      id: "28",
      label: "Action",
      items: [
        {
          id: "tmdb:1726",
          name: "Iron Man",
          year: 2008,
          poster: "https://media.themoviedb.org/t/p/w500/iron.jpg",
          kind: "movie",
        },
        {
          id: "tmdb:801688",
          name: "Kalki 2898-AD",
          year: 2024,
          poster: "https://media.themoviedb.org/t/p/w500/kalki.jpg",
          kind: "movie",
        },
      ],
    },
    {
      id: "35",
      label: "Comedy",
      items: [{ id: "tmdb:1303331", name: "Dhamaal 4", year: 2026, kind: "movie" }],
    },
  ],
};

function renderInRouter(element: ReactNode, path = "/") {
  const rootRoute = createRootRoute();
  const page = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => <>{element}</>,
  });
  const watch = createRoute({
    getParentRoute: () => rootRoute,
    path: "/watch/$id",
    // The same thing the "/" route shows: these tests hand in whatever component they mean to render.
    component: () => <>{element}</>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([page, watch]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router as never} />);
  return router;
}

function Wall() {
  const { rails } = useCatalogue("movie");
  return (
    <div>
      {rails.map((rail) => (
        <PosterRail key={rail.id} rail={rail} />
      ))}
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (target: string) => {
      if (String(target).includes("/api/vod/catalogue")) {
        return new Response(JSON.stringify(API), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("{}", { status: 200 });
    }),
  );
});

describe("the catalogue wall", () => {
  it("shows the bundle's rails before the server answers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    renderInRouter(<Wall />);
    expect(await screen.findByTestId(`rail-${SEED_RAILS[0]!.id}`)).toBeTruthy();
    expect(screen.getAllByTestId("catalogue-card").length).toBeGreaterThan(5);
  });

  it("replaces them with the catalogue's rails, poster and all", async () => {
    renderInRouter(<Wall />);
    await waitFor(() => expect(screen.getByTestId("rail-35")).toBeTruthy());
    expect(screen.getByTestId("rail-28").textContent).toContain("Action");
    expect(screen.getByTestId("rail-35").textContent).toContain("Comedy");
    const poster = screen.getByAltText("Iron Man").getAttribute("src");
    expect(poster).toContain("media.themoviedb.org");
    // A card without a poster is still a card: the brand gradient stands in.
    expect(screen.getByRole("link", { name: /Dhamaal 4/ })).toBeTruthy();
  });

  it("opens the film a poster names, by its id", async () => {
    const router = renderInRouter(<Wall />);
    const card = await screen.findByRole("link", { name: /Iron Man/ });
    fireEvent.click(card);
    // A path writes `tmdb-1726`: a colon would be escaped and read badly in a shared link.
    await waitFor(() => expect(router.state.location.pathname).toBe("/watch/tmdb-1726"));
  });

  it("never prints an id where a person can read it", async () => {
    renderInRouter(<Wall />);
    await waitFor(() => expect(screen.getByTestId("rail-28")).toBeTruthy());
    const shown = document.body.textContent ?? "";
    expect(shown).not.toMatch(/tmdb[:-]\d/);
    expect(shown).not.toMatch(/tt\d{6,}/);
    // A poster still knows its address; the address bar is where that belongs.
    expect(screen.getByRole("link", { name: /Iron Man/ }).getAttribute("href")).toMatch(
      /^\/watch\/tmdb-1726\?title=/,
    );
  });

  it("keeps the bundle's rails when the catalogue fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("no", { status: 500 })),
    );
    renderInRouter(<Wall />);
    await waitFor(() => expect(screen.getAllByTestId("catalogue-card").length).toBeGreaterThan(5));
  });
});

describe("a title, playing on the server that can play it", () => {
  it("starts on AutoEmbed Server 1 for a TMDB id and offers Server 2", async () => {
    renderInRouter(<FramedTitle id="tmdb:1726" title="Iron Man" />, "/watch/tmdb-1726");
    const frame = await screen.findByTestId("title-frame");
    const url = new URL(frame.getAttribute("src")!);
    expect(url.origin + url.pathname).toBe("https://player.autoembed.app/embed/movie/1726");
    expect(url.searchParams.get("server")).toBe("1");
    expect(screen.getByTestId("server-server1").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("server-server2")).toBeTruthy();
    expect(document.body.textContent).not.toContain("tmdb:1726");
  });

  it("switches from Server 1 to Server 2 without losing the title", async () => {
    renderInRouter(<FramedTitle id="tmdb:1726" />, "/watch/tmdb-1726");
    await screen.findByTestId("title-frame");
    fireEvent.click(screen.getByTestId("server-server2"));
    await waitFor(() => {
      const url = new URL(screen.getByTestId("title-frame").getAttribute("src")!);
      expect(url.searchParams.get("server")).toBe("2");
    });
  });

  it("plays an IMDb ref and keeps its provider id out of visible chrome", async () => {
    renderInRouter(<FramedTitle id="tt1375666" title="Inception" />, "/watch/tt1375666");
    const frame = await screen.findByTestId("title-frame");
    expect(frame.getAttribute("src")).toContain("/embed/movie/tt1375666");
    expect(screen.getByTestId("server-server2")).toBeTruthy();
    expect(document.body.textContent).not.toContain("tt1375666");
  });

  it("opens a catalogued series on episode one instead of the movie endpoint", async () => {
    renderInRouter(
      <FramedTitle id="tt1839578" title="Person of Interest" mediaType="tv" />,
      "/watch/tt1839578",
    );
    const frame = await screen.findByTestId("title-frame");
    expect(new URL(frame.getAttribute("src")!).pathname).toBe("/embed/tv/tt1839578/1/1");
  });

  it("opens the requested TV episode on the selected generic server", async () => {
    renderInRouter(<FramedTitle id="tmdb:94605" season={2} episode={3} />, "/watch/tmdb-94605");
    const frame = await screen.findByTestId("title-frame");
    const url = new URL(frame.getAttribute("src")!);
    expect(url.pathname).toBe("/embed/tv/94605/2/3");
    expect(url.searchParams.get("server")).toBe("1");
  });
});
