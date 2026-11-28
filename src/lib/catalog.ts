import { TITLE_PRESETS } from "@/lib/vidembed";

export type Title = {
  /** The id to give the player: `tt1375666` (IMDb) or `tmdb:27205`. Also the `/watch/<id>` path. */
  id: string;
  name: string;
  year: number;
  tag: string;
  hue: number;
  kind: "movie" | "series";
  progress?: number;
};

/**
 * The rails are the film side of the app, and until now they were invented: "Echoes of Dust",
 * "The North Line" -- titles that do not exist, opening a player that had nothing behind it. A
 * poster you cannot watch is worse than no poster.
 *
 * So these are real titles with real ids, and their ids are what the player takes. The id is the
 * name: `tt1375666` on a poster opens Inception in the embed, and a `tmdb:` id does the same for
 * anything the rails do not list.
 */
const tags: Record<string, string> = {
  tt1375666: "Sci‑Fi",
  tt9218128: "Action",
  tt0816692: "Sci‑Fi",
  tt15398776: "Biography",
  tt0903747: "Crime",
  tt4574334: "Sci‑Fi",
  tt11198330: "Fantasy",
  tt11280740: "Mystery",
};

const progress: Record<string, number> = {
  tt1375666: 62,
  tt0903747: 30,
  tt11198330: 15,
};

export const titles: Title[] = TITLE_PRESETS.map((preset, index) => ({
  id: preset.ref,
  name: preset.name,
  year: preset.year,
  tag: tags[preset.ref] ?? "Featured",
  hue: (index * 47) % 360,
  kind: preset.kind === "tv" ? "series" : "movie",
  ...(progress[preset.ref] !== undefined ? { progress: progress[preset.ref]! } : {}),
}));

export const channels = [
  { no: 101, name: "Nova News", now: "World Tonight", next: "Market Wrap", hue: 220, pct: 45 },
  { no: 102, name: "Arena Sports", now: "Champions League Live", next: "Post‑match", hue: 140, pct: 70 },
  { no: 103, name: "CineMax One", now: "Atlas Falls", next: "Low Orbit", hue: 30, pct: 20 },
  { no: 104, name: "Kids Planet", now: "Tiny Rockets", next: "Ocean Pals", hue: 300, pct: 55 },
  { no: 105, name: "Wild Earth", now: "Savanna Nights", next: "Deep Blue", hue: 100, pct: 85 },
  { no: 106, name: "Tune TV", now: "Top 40 Countdown", next: "Unplugged", hue: 350, pct: 10 },
];

/**
 * Poster gradient confined to the v.4.9 crimson band (340..360, 0..20).
 * Any input hue is mapped into crimson -> rose -> warm wine so a wall of
 * tiles reads as one brand instead of a rainbow. See docs/v49/ui-crimson-4.9.45.md.
 */
export const crimsonHue = (hue: number) => {
  const t = (((hue % 360) + 360) % 360) / 360;
  return 340 + t * 40; // 340..380 wraps through 360 into 0..20
};

export const poster = (hue: number) => {
  const h = crimsonHue(hue);
  return `linear-gradient(160deg, oklch(0.55 0.15 ${h}) 0%, oklch(0.25 0.08 ${h + 10}) 60%, oklch(0.12 0.02 ${h}) 100%)`;
};
