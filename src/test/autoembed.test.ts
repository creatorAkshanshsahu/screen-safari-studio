import { describe, expect, it } from "vitest";
import { autoembedUrl, availablePlayers } from "@/lib/players";
import { titleRefParts } from "@/lib/vidembed";

describe("documented AutoEmbed addresses", () => {
  it("uses the movie IMDb address", () => {
    expect(autoembedUrl("tt3359350")).toBe("https://player.autoembed.app/embed/movie/tt3359350");
  });
  it("uses the movie TMDB address", () => {
    expect(autoembedUrl("tmdb:359410")).toBe("https://player.autoembed.app/embed/movie/359410");
  });
  it("uses season and episode for a series", () => {
    expect(autoembedUrl("tmdb:1396", { season: 1, episode: 1 })).toBe("https://player.autoembed.app/embed/tv/1396/1/1");
  });
  it("preserves the chosen server", () => {
    expect(autoembedUrl("tmdb:1396", { season: 1, episode: 1, server: 2 })).toBe("https://player.autoembed.app/embed/tv/1396/1/1?server=2");
  });
  it("uses the exact drama title slug and episode", () => {
    expect(autoembedUrl("drama:kissed-by-the-rain-2024", { episode: 11, server: 3 })).toBe("https://drama.autoembed.cc/embed/kissed-by-the-rain-2024-episode-11?server=3");
  });
  it("uses the anime domain, not the drama domain", () => {
    expect(autoembedUrl("anime:yao-shen-ji-8th-season-2024", { episode: 23 })).toBe("https://anime.autoembed.cc/embed/yao-shen-ji-8th-season-2024-episode-23");
  });
  it("accepts serial routes without treating them as TMDB IDs", () => {
    expect(titleRefParts("drama:kissed-by-the-rain-2024")).toEqual({ ref: "drama:kissed-by-the-rain-2024" });
    expect(availablePlayers("anime:yao-shen-ji-8th-season-2024")).toEqual(["anime"]);
    expect(autoembedUrl("not/a/title")).toBeNull();
  });
});