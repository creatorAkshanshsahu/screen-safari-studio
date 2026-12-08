import { describe, expect, it } from "vitest";

import {
  SEED_RAILS,
  discoverUrl,
  parseCataloguePage,
  railFor,
  upgradePoster,
} from "@/lib/vod-catalogue";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  availablePlayers,
  autoEmbedUrl,
  playerUrl,
  readLanguage,
  resolvePlayer,
  slugifyTitle,
  titleSlugEmbedUrl,
  tmdbIdOf,
  writeLanguage,
} from "@/lib/players";
import { normalizePirateCatalogue } from "@/lib/vod-gateway";
import {
  handlePlayerMessage,
  progressKey,
  readProgress,
  writeProgress,
} from "@/lib/watch-progress";

describe("AutoEmbed movie and TV servers", () => {
  it("uses the movie path for TMDB ids and labels both choices generically", () => {
    const one = new URL(autoEmbedUrl("tmdb:359410", {}, "server1")!);
    const two = new URL(autoEmbedUrl("359410", {}, "server2")!);
    expect(one.origin + one.pathname).toBe("https://player.autoembed.app/embed/movie/359410");
    expect(one.searchParams.get("server")).toBe("1");
    expect(two.searchParams.get("server")).toBe("2");
    expect(availablePlayers("tmdb:359410")).toEqual(["server1", "server2"]);
    expect(resolvePlayer("tmdb:359410")).toBe("server1");
  });

  it("accepts prefixed IMDb ids and builds TV episodes with season and episode", () => {
    const movie = new URL(autoEmbedUrl("tt3359350", {}, "server2")!);
    expect(movie.pathname).toBe("/embed/movie/tt3359350");
    expect(movie.searchParams.get("server")).toBe("2");
    const episode = new URL(autoEmbedUrl("tt0903747", { season: 1, episode: 1 }, "server1")!);
    expect(episode.pathname).toBe("/embed/tv/tt0903747/1/1");
    expect(playerUrl("tt0903747", "server2", { season: 2, episode: 3 })).toContain(
      "/embed/tv/tt0903747/2/3?server=2",
    );
  });

  it("keeps ids in provider URLs and not in server labels", () => {
    expect(tmdbIdOf("tmdb:1726")).toBe("1726");
    expect(tmdbIdOf("tt1375666")).toBeNull();
    expect(resolvePlayer("tt1375666", "server2")).toBe("server2");
    expect(resolvePlayer("unknown-title")).toBeNull();
  });
});

describe("Anime and drama title-slug embeds", () => {
  it("slugifies a catalogue title", () => {
    expect(slugifyTitle("Yao Shen Ji 8th Season (2024)")).toBe("yao-shen-ji-8th-season-2024");
  });

  it("builds an anime episode address from its title slug", () => {
    const url = new URL(titleSlugEmbedUrl("anime:yao-shen-ji-8th-season-2024", { episode: 23 })!);
    expect(url.origin + url.pathname).toBe(
      "https://anime.autoembed.cc/embed/yao-shen-ji-8th-season-2024-episode-23",
    );
    expect(
      new URL(titleSlugEmbedUrl("anime:one-piece", { episode: 3 }, "server2")!).searchParams.get(
        "server",
      ),
    ).toBe("2");
  });

  it("uses the documented drama server numbers 3 and 4", () => {
    const first = new URL(
      titleSlugEmbedUrl("drama:kissed-by-the-rain-2024", { episode: 11 }, "server1")!,
    );
    const second = new URL(
      titleSlugEmbedUrl("drama:the-player-2-master-of-swindlers-2024", { episode: 12 }, "server2")!,
    );
    expect(first.origin + first.pathname).toBe(
      "https://drama.autoembed.cc/embed/kissed-by-the-rain-2024-episode-11",
    );
    expect(first.searchParams.get("server")).toBe("3");
    expect(second.searchParams.get("server")).toBe("4");
  });
});

describe("catalogue JSON normalization", () => {
  it("normalizes the bot's movie metadata into playable title refs", () => {
    const items = normalizePirateCatalogue({
      ok: true,
      movies: [
        {
          tmdbId: 359410,
          type: "movie",
          title: "The Martian",
          year: 2015,
          overview: "An astronaut survives.",
          rating: 8.0,
          poster: "https://img.example/poster.jpg",
          backdrop: "https://img.example/backdrop.jpg",
          genres: ["Adventure"],
        },
      ],
    });
    expect(items[0]).toMatchObject({
      id: "tmdb:359410",
      name: "The Martian",
      kind: "movie",
      year: 2015,
      overview: "An astronaut survives.",
      rating: 8,
      genres: ["Adventure"],
    });
    expect(items[0]?.backdrop).toContain("backdrop.jpg");
  });

  it("keeps a useful local fallback and correctly drops nameless cards", () => {
    for (const rail of SEED_RAILS) {
      expect(rail.items.length).toBeGreaterThan(0);
      for (const item of rail.items) {
        expect(item.id).toMatch(/^(?:tmdb:\d+|tt\d{6,})$/);
        expect(item.name.length).toBeGreaterThan(1);
      }
    }
    expect(railFor("28", []).items.length).toBeGreaterThan(0);
    expect(railFor("28", [], "tv").items.length).toBe(0);
    expect(railFor("16", []).items.length).toBeGreaterThan(0);
  });

  it("reads ids, names, posters and years out of the TMDB fallback markup", () => {
    const html = `<div class="card"><a href="/movie/1726-iron-man"><img src="https://media.themoviedb.org/t/p/w220/iron.jpg" alt="Iron Man"></a><span>May 2, 2008</span></div>`;
    const parsed = parseCataloguePage(html);
    expect(parsed[0]).toMatchObject({ id: "tmdb:1726", name: "Iron Man", year: 2008 });
    expect(upgradePoster("https://image.tmdb.org/t/p/w92/abc.jpg")).toBe(
      "https://image.tmdb.org/t/p/w500/abc.jpg",
    );
  });

  it("asks the old fallback for a genre without requiring credentials", () => {
    const url = new URL(discoverUrl("28", "movie"));
    expect(url.searchParams.get("with_genres")).toBe("28");
    expect(url.toString()).not.toContain("api_key");
  });
});

describe("Hindi preference remains stored locally", () => {
  it("keeps Hindi as default and remembers a different local preference", () => {
    expect(LANGUAGES[0]!.code).toBe("hi");
    expect(DEFAULT_LANGUAGE).toBe("hi");
    window.localStorage.clear();
    expect(readLanguage()).toBe("hi");
    writeLanguage("tam");
    expect(readLanguage()).toBe("tam");
  });
});

describe("resume", () => {
  it("keeps a position per title and episode", () => {
    window.localStorage.clear();
    writeProgress("tmdb:94605", 272.8, 3000, 2, 3);
    expect(readProgress("tmdb:94605", 2, 3)?.seconds).toBe(272);
    expect(readProgress("tmdb:94605", 2, 4)).toBeNull();
    expect(progressKey("tmdb:94605", 2, 3)).toBe("streamr.watch.v1.tmdb:94605:s2e3");
  });

  it("accepts only documented player events", () => {
    const writes: Array<[string, number]> = [];
    const write = (ref: string, seconds: number) => writes.push([ref, seconds]);
    handlePlayerMessage(
      { type: "TGFLIX_EVENT", event: "timeupdate", tmdbId: 94605, currentTime: 91, duration: 3000 },
      write,
    );
    expect(writes).toEqual([["tmdb:94605", 91]]);
    handlePlayerMessage(
      { type: "SOMETHING_ELSE", event: "timeupdate", tmdbId: 1, currentTime: 5 },
      write,
    );
    expect(writes).toHaveLength(1);
  });
});
