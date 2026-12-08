import { beforeEach, describe, expect, it, vi } from "vitest";

type TestTitle = {
  id?: string;
  name?: string;
  kind?: string;
  overview?: string;
  rating?: number;
  backdrop?: string;
};
type TestRail = { label: string; items: TestTitle[] };
type ApiBody = { ok?: boolean; source?: string; rails?: TestRail[]; items?: TestTitle[] };

const BOT = {
  ok: true,
  generatedAt: "2026-11-13T00:00:00Z",
  movies: [
    {
      tmdbId: 1726,
      type: "movie",
      title: "Iron Man",
      year: 2008,
      overview: "A hero in a suit.",
      rating: 7.9,
      poster: "https://img.example/iron-poster.jpg",
      backdrop: "https://img.example/iron-backdrop.jpg",
      genres: ["Action"],
    },
    {
      tmdbId: 359410,
      type: "movie",
      title: "The Martian",
      year: 2015,
      rating: 8.0,
      poster: "https://img.example/martian.jpg",
      genres: ["Adventure"],
    },
  ],
};
const TVMAZE = [
  {
    name: "Person of Interest",
    premiered: "2011-09-22",
    genres: ["Action", "Crime"],
    rating: { average: 8.8 },
    image: { medium: "https://tvmaze.example/poi.jpg" },
    externals: { imdb: "tt1839578" },
    summary: "Crime series",
  },
  {
    name: "One Piece",
    premiered: "1999-10-20",
    genres: ["Action", "Anime"],
    rating: { average: 8.7 },
    image: { medium: "https://tvmaze.example/one-piece.jpg" },
    externals: { imdb: "tt0388629" },
    summary: "<p>Anime series</p>",
  },
  {
    name: "Kissed by the Rain",
    premiered: "2024-04-01",
    genres: ["Drama"],
    rating: { average: 7.4 },
    image: { medium: "https://tvmaze.example/drama.jpg" },
    externals: { imdb: "tt1234567" },
    summary: "Romantic drama",
  },
];

async function ask(path: string): Promise<{ status: number; body: ApiBody }> {
  const { maybeHandleVodRequest } = await import("@/lib/vod-gateway");
  const response = await maybeHandleVodRequest(new Request(`https://app.test/api/vod/${path}`));
  expect(response).not.toBeNull();
  return { status: response!.status, body: (await response!.json()) as ApiBody };
}

function mockSources() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (target: RequestInfo | URL) => {
      const address = String(target);
      if (address.includes("api/v1/catalog"))
        return new Response(JSON.stringify(BOT), { status: 200 });
      if (address.includes("api.tvmaze.com/shows"))
        return new Response(JSON.stringify(TVMAZE), { status: 200 });
      if (address.includes("api.tvmaze.com/search"))
        return new Response(JSON.stringify([]), { status: 200 });
      if (address.includes("v2.sg.media-imdb.com"))
        return new Response(
          JSON.stringify({
            d: [
              {
                id: "tt1375666",
                l: "Inception",
                qid: "feature",
                y: 2010,
                i: { imageUrl: "https://img.example/inception.jpg" },
              },
              { id: "tt0903747", l: "Breaking Bad", qid: "tvSeries", y: 2008 },
            ],
          }),
          { status: 200 },
        );
      if (address.includes("themoviedb.org")) return new Response("", { status: 503 });
      return new Response("{}", { status: 200 });
    }),
  );
}

beforeEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
});

describe("/api/vod/catalogue", () => {
  it("returns the pirate-bot JSON catalogue with its real metadata", async () => {
    mockSources();
    const { status, body } = await ask("catalogue?kind=movie");
    expect(status).toBe(200);
    expect(body.source).toBe("piratebot");
    const allMovies = body.rails?.find((rail) => rail.label === "All Movies");
    expect(allMovies?.items[0]).toMatchObject({
      id: "tmdb:1726",
      name: "Iron Man",
      overview: "A hero in a suit.",
      rating: 7.9,
      backdrop: "https://img.example/iron-backdrop.jpg",
    });
    expect(allMovies?.items.some((item) => item.name === "Inception")).toBe(true);
    expect(body.rails?.some((rail) => rail.label === "Sci-Fi" && rail.items.length > 0)).toBe(true);
    expect(body.rails?.some((rail) => rail.label === "Documentary" && rail.items.length > 0)).toBe(
      true,
    );
  });

  it("returns populated series, anime and drama rails from TVMaze JSON", async () => {
    mockSources();
    const series = await ask("catalogue?kind=tv");
    const anime = await ask("catalogue?kind=anime");
    const drama = await ask("catalogue?kind=drama");
    expect(
      series.body.rails
        ?.flatMap((rail) => rail.items)
        .some((item) => item.name === "Person of Interest"),
    ).toBe(true);
    expect(anime.body.rails?.[0]?.items[0]).toMatchObject({
      id: "anime:one-piece-1999",
      kind: "anime",
    });
    expect(drama.body.rails?.[0]?.items[0]).toMatchObject({
      id: "drama:kissed-by-the-rain-2024",
      kind: "drama",
    });
  });

  it("keeps the site populated if both external JSON services refuse the request", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    const { body } = await ask("catalogue?kind=movie");
    expect(body.ok).toBe(true);
    expect(body.source).toBe("bundle");
    expect(body.rails?.length).toBeGreaterThan(0);
    expect(body.rails?.some((rail) => rail.items.length > 0)).toBe(true);
  });

  it("finds film and series titles by name, including IMDb suggestion results", async () => {
    mockSources();
    const film = await ask("search?q=Inception");
    expect(film.body.items).toContainEqual(
      expect.objectContaining({ id: "tt1375666", name: "Inception", kind: "movie" }),
    );
    const series = await ask("search?q=Breaking%20Bad");
    expect(series.body.items).toContainEqual(
      expect.objectContaining({ id: "tt0903747", name: "Breaking Bad", kind: "tv" }),
    );
  });

  it("exposes new releases and popular titles as distinct data rails", async () => {
    mockSources();
    const popular = await ask("most-watched?kind=movie");
    expect(popular.body.items?.length).toBeGreaterThanOrEqual(2);
    expect(popular.body.items?.[0]?.name).toBe("The Martian");
    const releases = await ask("new-releases?kind=movie");
    expect(releases.body.ok).toBe(true);
    expect(Array.isArray(releases.body.items)).toBe(true);
  });

  it("ignores unknown paths", async () => {
    const { maybeHandleVodRequest } = await import("@/lib/vod-gateway");
    expect(
      await maybeHandleVodRequest(new Request("https://app.test/api/live/channels")),
    ).toBeNull();
  });
});
