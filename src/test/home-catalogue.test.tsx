import { RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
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
        { id: "tmdb:1726", name: "Iron Man", year: 2008, poster: "https://media.themoviedb.org/t/p/w500/iron.jpg", kind: "movie" },
        { id: "tmdb:801688", name: "Kalki 2898-AD", year: 2024, poster: "https://media.themoviedb.org/t/p/w500/kalki.jpg", kind: "movie" },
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
  const page = createRoute({ getParentRoute: () => rootRoute, path: "/", component: () => <>{element}</> });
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
        return new Response(JSON.stringify(API), { status: 200, headers: { "content-type": "application/json" } });
      }
      return new Response("{}", { status: 200 });
    }),
  );
});

describe("the catalogue wall", () => {
  it("shows the bundle's rails before the server answers", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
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
    expect(shown).not.toMatch(/tmdb[:\-]\d/);
    expect(shown).not.toMatch(/tt\d{6,}/);
    // A poster still knows its address; the address bar is where that belongs.
    expect(screen.getByRole("link", { name: /Iron Man/ }).getAttribute("href")).toBe("/watch/tmdb-1726");
  });

  it("keeps the bundle's rails when the catalogue fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));
    renderInRouter(<Wall />);
    await waitFor(() => expect(screen.getAllByTestId("catalogue-card").length).toBeGreaterThan(5));
  });
});

describe("a title, playing on the server that can play it", () => {
  it("starts on TGVID X for a TMDB id, and offers both servers", async () => {
    renderInRouter(<FramedTitle id="tmdb:1726" />, "/watch/tmdb-1726");
    const frame = await screen.findByTestId("title-frame");
    expect(frame.getAttribute("src")).toContain("tgvidx.lovable.app/embed/movie/1726");
    expect(screen.getByTestId("server-tgvidx").getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByTestId("server-vidembed")).toBeTruthy();
  });

  it("switches server without losing the title", async () => {
    renderInRouter(<FramedTitle id="tmdb:1726" />, "/watch/tmdb-1726");
    await screen.findByTestId("title-frame");
    fireEvent.click(screen.getByTestId("server-vidembed"));
    await waitFor(() =>
      expect(screen.getByTestId("title-frame").getAttribute("src")).toContain("vidembed.sumanonline.com"),
    );
  });

  it("plays an IMDb id on the only server that takes one, and says nothing else can", async () => {
    renderInRouter(<FramedTitle id="tt1375666" />, "/watch/tt1375666");
    const frame = await screen.findByTestId("title-frame");
    expect(frame.getAttribute("src")).toContain("vidembed.sumanonline.com");
    expect(screen.queryByTestId("server-tgvidx")).toBeNull();
  });

  it("asks for Hindi unless told otherwise, and remembers being told", async () => {
    renderInRouter(<FramedTitle id="tmdb:1726" />, "/watch/tmdb-1726");
    await screen.findByTestId("title-frame");
    expect(new URL(screen.getByTestId("title-frame").getAttribute("src")!).searchParams.get("lang")).toBe("hi");

    fireEvent.change(screen.getByLabelText("Audio language"), { target: { value: "tam" } });
    await waitFor(() =>
      expect(new URL(screen.getByTestId("title-frame").getAttribute("src")!).searchParams.get("lang")).toBe("tam"),
    );
    expect(window.localStorage.getItem("streamr.lang.v1")).toBe("tam");
  });

  it("reopens an episode from the position it was left at", async () => {
    window.localStorage.setItem(
      "streamr.watch.v1.tmdb:94605:s2e3",
      JSON.stringify({ seconds: 272, duration: 3000, at: Date.now() }),
    );
    renderInRouter(<FramedTitle id="tmdb:94605" season={2} episode={3} />, "/watch/tmdb-94605");
    const frame = await screen.findByTestId("title-frame");
    const url = new URL(frame.getAttribute("src")!);
    expect(url.pathname).toBe("/embed/tv/94605/2/3");
    expect(url.searchParams.get("t")).toBe("272");
    expect(screen.getByText(/Resuming at 4:32/)).toBeTruthy();
  });
});
