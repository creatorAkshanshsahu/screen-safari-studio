import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `/api/vod/catalogue` — the home page's rails, assembled where TMDB can be read.
 *
 * The browser cannot read themoviedb.org (no CORS header), which is why this endpoint exists at all.
 * What matters is that it never hands the page an empty guide: a refused read falls back to the ids
 * the bundle carries, and says which source answered.
 */

const PAGE = `
  <div class="card"><a href="/movie/1726-iron-man"><img src="https://media.themoviedb.org/t/p/w220_and_h330_face/78lPtwv72eTNqFW9COBYI0dWDJa.jpg" alt="Iron Man"></a>
    <span class="release_date">May 2, 2008</span></div>
  <div class="card"><a href="/movie/801688-2898"><img src="https://media.themoviedb.org/t/p/w220_and_h330_face/xRKmgcRUpjDubuWdHWpnXsdytY5.jpg" alt="Kalki 2898-AD"></a>
    <span class="release_date">2024-06-26</span></div>
`;

async function ask(query = ""): Promise<{ status: number; body: any }> {
  const { maybeHandleVodRequest } = await import("@/lib/vod-gateway");
  const response = await maybeHandleVodRequest(new Request(`https://app.test/api/vod/catalogue${query}`));
  expect(response).not.toBeNull();
  return { status: response!.status, body: await response!.json() };
}

beforeEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
});

describe("/api/vod/catalogue", () => {
  it("returns a rail per genre, read from TMDB on the server", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(PAGE, { status: 200 })));
    const { status, body } = await ask("?genres=28,35");
    expect(status).toBe(200);
    expect(body.source).toBe("tmdb");
    expect(body.rails.map((r: any) => r.label)).toEqual(["Action", "Comedy"]);
    expect(body.rails[0].items[0]).toMatchObject({ id: "tmdb:1726", name: "Iron Man", year: 2008 });
  });

  it("asks TMDB for the genre and the kind, and nothing that needs a key", async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL) => new Response(PAGE, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await ask("?genres=28&kind=tv");
    const asked = new URL(String(fetchMock.mock.calls[0]![0]));
    expect(asked.pathname).toBe("/discover/tv");
    expect(asked.searchParams.get("with_genres")).toBe("28");
    expect(asked.toString()).not.toContain("api_key");
  });

  it("falls back to the bundle's own ids when TMDB refuses, rather than to an empty page", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 503 })));
    const { body } = await ask("?genres=28");
    expect(body.source).toBe("bundle");
    expect(body.rails[0].items.length).toBeGreaterThan(0);
    expect(body.rails[0].items[0].id).toMatch(/^tmdb:\d+$/);
  });

  it("survives a network that throws", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }));
    const { body } = await ask("?genres=28,35");
    expect(body.ok).toBe(true);
    expect(body.rails.length).toBeGreaterThan(0);
  });

  it("ignores genres it does not know, and answers other paths with null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(PAGE, { status: 200 })));
    const { body } = await ask("?genres=28,nonsense");
    expect(body.rails.map((r: any) => r.id)).toEqual(["28"]);

    const { maybeHandleVodRequest } = await import("@/lib/vod-gateway");
    expect(await maybeHandleVodRequest(new Request("https://app.test/api/live/channels"))).toBeNull();
  });
});
