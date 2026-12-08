import { beforeEach, describe, expect, it } from "vitest";
import { readRecentlyViewed, rememberRecentlyViewed } from "@/lib/recently-viewed";
import type { CatalogueTitle } from "@/lib/vod-catalogue";

const ironMan: CatalogueTitle = { id: "tmdb:1726", name: "Iron Man", kind: "movie" };
const anime: CatalogueTitle = { id: "anime:one-piece-1999", name: "One Piece", kind: "anime" };

beforeEach(() => window.localStorage.clear());

describe("recently viewed titles", () => {
  it("stores a compact per-browser history and moves re-opened titles to the front", () => {
    rememberRecentlyViewed(ironMan);
    rememberRecentlyViewed(anime);
    rememberRecentlyViewed(ironMan);
    expect(readRecentlyViewed().map((item) => item.id)).toEqual([
      "tmdb:1726",
      "anime:one-piece-1999",
    ]);
    expect(window.localStorage.getItem("streamr.recent.v1")).toContain("Iron Man");
  });
});
