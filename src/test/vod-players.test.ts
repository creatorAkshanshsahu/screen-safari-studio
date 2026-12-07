import { describe, expect, it } from "vitest";

import { SEED_RAILS, discoverUrl, parseCataloguePage, railFor, upgradePoster } from "@/lib/vod-catalogue";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  availablePlayers,
  playerUrl,
  readLanguage,
  resolvePlayer,
  tmdbIdOf,
  tgvidxUrl,
  writeLanguage,
} from "@/lib/players";
import { handlePlayerMessage, progressKey, readProgress, writeProgress } from "@/lib/watch-progress";

/**
 * "use tgvidx, embed movies with vidembed, and the home page should show films by category."
 *
 * Three claims to pin, because each one can quietly stop being true:
 *
 *   1. TGVID X speaks its documentation (`/embed/movie/{tmdbId}`, `lang=hi`), and VidEmbed keeps
 *      speaking its own — a title with only an IMDb id still plays.
 *   2. Hindi is the default, not a setting somebody has to find.
 *   3. The catalogue parses the page TMDB actually serves, and falls back to ids this project
 *      fetched rather than to an empty home page.
 */

describe("TGVID X, as documented", () => {
  it("builds the movie address with a TMDB id", () => {
    const url = new URL(tgvidxUrl("1726"));
    expect(url.origin + url.pathname).toBe("https://tgvidx.lovable.app/embed/movie/1726");
    expect(url.searchParams.get("color")).toBe("e11d2e");
  });

  it("builds the episode address with season and episode in the path", () => {
    const url = new URL(tgvidxUrl("94605", { season: 1, episode: 3 }));
    expect(url.pathname).toBe("/embed/tv/94605/1/3");
  });

  it("passes the language, which is the reason it is the main player", () => {
    const url = new URL(tgvidxUrl("1726", { lang: "hi" }));
    expect(url.searchParams.get("lang")).toBe("hi");
    // …and the resume position, from the documented `t` parameter.
    expect(new URL(tgvidxUrl("1726", { startAt: 272.4 })).searchParams.get("t")).toBe("272");
  });
});

describe("which server can play what", () => {
  it("gives a TMDB id both servers, TGVID X first", () => {
    expect(availablePlayers("tmdb:1726")).toEqual(["tgvidx", "vidembed", "autoembed"]);
    expect(resolvePlayer("tmdb:1726")).toBe("tgvidx");
  });

  it("gives an IMDb id only VidEmbed, and says so rather than failing", () => {
    expect(availablePlayers("tt1375666")).toEqual(["vidembed", "autoembed"]);
    expect(resolvePlayer("tt1375666")).toBe("vidembed");
    expect(playerUrl("tt1375666", "tgvidx")).toBeNull();
    expect(new URL(playerUrl("tt1375666", "vidembed")!).searchParams.get("id")).toBe("tt1375666");
  });

  it("reads a learned preference only when that server can play the title", () => {
    expect(resolvePlayer("tmdb:1726", "vidembed")).toBe("vidembed");
    expect(resolvePlayer("tt1375666", "tgvidx")).toBe("vidembed");
  });

  it("strips the app's prefix before handing an id to somebody else", () => {
    expect(tmdbIdOf("tmdb:1726")).toBe("1726");
    expect(tmdbIdOf("1726")).toBe("1726");
    expect(tmdbIdOf("tt1375666")).toBeNull();
    expect(new URL(playerUrl("tmdb:1726", "vidembed")!).searchParams.get("id")).toBe("1726");
  });
});

describe("Hindi is the default", () => {
  it("is the first language and the one a fresh browser gets", () => {
    expect(LANGUAGES[0]!.code).toBe("hi");
    expect(DEFAULT_LANGUAGE).toBe("hi");
    window.localStorage.clear();
    expect(readLanguage()).toBe("hi");
  });

  it("remembers a different choice, and ignores nonsense", () => {
    window.localStorage.clear();
    writeLanguage("tam");
    expect(readLanguage()).toBe("tam");
    window.localStorage.setItem("streamr.lang.v1", "klingon");
    expect(readLanguage()).toBe("hi");
  });
});

describe("the catalogue page", () => {
  /** The shape TMDB serves: a card, its poster, its name, its date. */
  const HTML = `
    <div class="card v4 tight">
      <div class="image"><div class="poster">
        <a class="result" href="/movie/1726-iron-man"><img loading="lazy" class="poster"
          src="https://media.themoviedb.org/t/p/w220_and_h330_face/78lPtwv72eTNqFW9COBYI0dWDJa.jpg"
          alt="Iron Man"></a>
      </div></div>
      <div class="content"><h2><a class="result" href="/movie/1726-iron-man">Iron Man</a></h2>
        <span class="release_date">May 2, 2008</span></div>
    </div>
    <div class="card">
      <a href="/movie/801688-2898"><img src="https://media.themoviedb.org/t/p/w220_and_h330_face/xRKmgcRUpjDubuWdHWpnXsdytY5.jpg" alt="Kalki 2898-AD"></a>
      <span class="release_date">2024-06-26</span>
    </div>
    <div class="card"><a href="/tv/94605"><img alt="" src=""></a><span class="air_date">2021-11-06</span></div>
  `;

  it("reads ids, names, posters and years out of the real markup", () => {
    const titles = parseCataloguePage(HTML);
    expect(titles.map((t) => t.id)).toEqual(["tmdb:1726", "tmdb:801688"]);
    expect(titles[0]).toMatchObject({ name: "Iron Man", year: 2008 });
    // A card with no name at all is dropped rather than shown as a blank poster.
    expect(titles.some((t) => t.name === "")).toBe(false);
    // Posters are raised to a size that reads on a TV.
    expect(titles[0]!.poster).toContain("/t/p/w500/78lPtwv72eTNqFW9COBYI0dWDJa.jpg");
  });

  it("raises any poster size to the one the guide uses", () => {
    expect(upgradePoster("https://image.tmdb.org/t/p/w92/abc.jpg")).toBe("https://image.tmdb.org/t/p/w500/abc.jpg");
    expect(upgradePoster("https://image.tmdb.org/t/p/original/abc.jpg")).toBe("https://image.tmdb.org/t/p/w500/abc.jpg");
    // Something that is not a TMDB poster is left alone.
    expect(upgradePoster("https://example.com/x.jpg")).toBe("https://example.com/x.jpg");
  });

  it("asks TMDB for a genre, most-voted first, with no key in sight", () => {
    const url = new URL(discoverUrl("28", "movie"));
    expect(url.pathname).toBe("/discover/movie");
    expect(url.searchParams.get("with_genres")).toBe("28");
    expect(url.searchParams.get("sort_by")).toBe("vote_count.desc");
    expect(url.toString()).not.toContain("api_key");
    expect(new URL(discoverUrl("35", "tv")).pathname).toBe("/discover/tv");
  });

  it("falls back to ids this project actually fetched, never to an empty rail", () => {
    for (const rail of SEED_RAILS) {
      expect(rail.items.length).toBeGreaterThanOrEqual(10);
      for (const item of rail.items) {
        expect(item.id).toMatch(/^tmdb:\d+$/);
        expect(item.name.length).toBeGreaterThan(1);
        expect(item.poster).toContain("media.themoviedb.org");
      }
    }
    // A film rail survives an empty page; a show rail is dropped, because the bundle has no shows.
    expect(railFor("28", []).items.length).toBeGreaterThan(0);
    expect(railFor("28", [], "tv").items.length).toBe(0);
    expect(railFor("16", []).items.length).toBe(0);
  });
});

describe("resume", () => {
  it("keeps a position per title and per episode", () => {
    window.localStorage.clear();
    writeProgress("tmdb:94605", 272.8, 3000, 2, 3);
    expect(readProgress("tmdb:94605", 2, 3)?.seconds).toBe(272);
    // Another episode is not that episode.
    expect(readProgress("tmdb:94605", 2, 4)).toBeNull();
    expect(progressKey("tmdb:94605", 2, 3)).toBe("streamr.watch.v1.tmdb:94605:s2e3");
  });

  it("takes the embed's documented events, and nothing else", () => {
    const writes: Array<[string, number]> = [];
    const write = (ref: string, seconds: number) => writes.push([ref, seconds]);

    handlePlayerMessage({ type: "TGFLIX_EVENT", event: "timeupdate", tmdbId: 94605, currentTime: 91, duration: 3000 }, write);
    expect(writes).toEqual([["tmdb:94605", 91]]);

    // A message from something that is not the player is ignored…
    handlePlayerMessage({ type: "SOMETHING_ELSE", event: "timeupdate", tmdbId: 1, currentTime: 5 }, write);
    // …as is an event the page has no business storing…
    handlePlayerMessage({ type: "TGFLIX_EVENT", event: "volume", tmdbId: 1, currentTime: 5 }, write);
    // …and a NaN.
    handlePlayerMessage({ type: "TGFLIX_EVENT", event: "timeupdate", tmdbId: 1, currentTime: "soon" }, write);
    expect(writes).toHaveLength(1);
  });
});
