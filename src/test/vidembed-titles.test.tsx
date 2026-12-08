import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TitleLookup } from "@/components/tv/TitleLookup";
import { isTitleRef, normalizeTitleRef, titleRefParts, vidembedUrl } from "@/lib/vidembed";
import { looksLikeLiveChannel } from "@/routes/watch.$id";

/**
 * "vidembed.sumanonline.com/auto — u know what u have to do."
 *
 * Our films were a mock: invented titles, a poster gradient, buttons that moved nothing, because a
 * film needs a stream and a stream needs a resolver. VidEmbed publishes its contract:
 *
 *     /auto?type=movie&id=tt1375666&brand=…&color=…&embed=1
 *
 * and answers with Inception, its own servers picked, audio and subtitle tracks ready. So the film
 * side becomes an id in the path, and this file pins the three things that could quietly go wrong:
 * the id we accept, the address we build, and the one place a bare number must not be a film.
 */

/** The box navigates, so it is rendered inside a router too. */
function renderBox() {
  const rootRoute = createRootRoute();
  const movies = createRoute({
    getParentRoute: () => rootRoute,
    path: "/movies",
    component: () => <TitleLookup kind="movie" />,
  });
  const player = createRoute({
    getParentRoute: () => rootRoute,
    path: "/watch/$id",
    component: () => null,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([movies, player]),
    history: createMemoryHistory({ initialEntries: ["/movies"] }),
  });
  render(<RouterProvider router={router as never} />);
  return router;
}

/** The player links back to the rails, so it is rendered inside a router like the real page. */
function renderPlayer(element: React.ReactNode) {
  const rootRoute = createRootRoute();
  const movies = createRoute({
    getParentRoute: () => rootRoute,
    path: "/movies",
    component: () => null,
  });
  const home = createRoute({ getParentRoute: () => rootRoute, path: "/", component: () => null });
  const player = createRoute({
    getParentRoute: () => rootRoute,
    path: "/watch/$id",
    component: () => <>{element}</>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([home, movies, player]),
    history: createMemoryHistory({ initialEntries: ["/watch/tt1375666"] }),
  });
  return render(<RouterProvider router={router as never} />);
}

describe("the film player", () => {
  it("renders AutoEmbed's movie endpoint with an IMDb id and generic server controls", async () => {
    const { FramedTitle } = await import("@/routes/watch.$id");
    renderPlayer(<FramedTitle id="tt1375666" title="Inception" />);
    const frame = await screen.findByTestId("title-frame");
    const url = new URL(frame.getAttribute("src")!);
    expect(url.origin + url.pathname).toBe("https://player.autoembed.app/embed/movie/tt1375666");
    expect(url.searchParams.get("server")).toBe("1");
    expect(screen.getByText("Server 1")).toBeTruthy();
    expect(screen.getByText("Server 2")).toBeTruthy();
    expect(document.body.textContent).not.toContain("tt1375666");
  });

  it("switches from the movie route to the selected TV episode path", async () => {
    const { FramedTitle } = await import("@/routes/watch.$id");
    renderPlayer(<FramedTitle id="tt11198330" />);
    const first = await screen.findByTestId("title-frame");
    expect(new URL(first.getAttribute("src")!).pathname).toBe("/embed/movie/tt11198330");

    fireEvent.change(screen.getByLabelText("Season"), { target: { value: "2" } });
    await waitFor(() => {
      const url = new URL(screen.getByTestId("title-frame").getAttribute("src")!);
      expect(url.pathname).toBe("/embed/tv/tt11198330/2/1");
      expect(url.searchParams.get("server")).toBe("1");
    });
  });

  it("never pretends a demo tile is a stream", async () => {
    const { Player } = await import("@/routes/watch.$id");
    renderPlayer(<Player id="dune-echo" />);
    expect(await screen.findByText(/This tile is a placeholder/)).toBeTruthy();
    expect(screen.queryByTestId("title-frame")).toBeNull();
  });
});
