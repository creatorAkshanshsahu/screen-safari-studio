import { useNavigate } from "@tanstack/react-router";
import { Play, Search } from "lucide-react";
import { useState } from "react";

import { TITLE_PRESETS, normalizeTitleRef } from "@/lib/vidembed";

/**
 * The one field the film side needs: a TMDB or IMDb id.
 *
 * Everything else about films here is a guess -- which poster, which genre, which year -- but the
 * id is not: it is the whole address, and the player behind it resolves the rest. So the box takes
 * what people actually paste (`tt1375666`, a full IMDb link, `27205`) and writes the id into the
 * path, where it survives a reload, a share and a bookmark.
 *
 * Presets are printed with their ids so a wrong one is visible rather than mysterious: the name and
 * the id sit next to each other, and either can be corrected in one field.
 */
export function TitleLookup({ kind }: { kind: "movie" | "tv" }) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const [bad, setBad] = useState(false);

  const presets = TITLE_PRESETS.filter((p) => p.kind === kind);

  const go = (raw: string) => {
    const ref = normalizeTitleRef(raw);
    if (!ref) {
      setBad(true);
      return;
    }
    setBad(false);
    void navigate({ to: "/watch/$id", params: { id: ref } });
  };

  return (
    <section className="glass mx-4 mb-4 rounded-2xl p-4 md:mx-10" data-testid="title-lookup">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          go(value);
        }}
      >
        <label htmlFor="title-id" className="flex items-center gap-2 text-sm font-bold">
          <Search className="size-4" /> Play an id
        </label>
        <input
          id="title-id"
          aria-label="TMDB or IMDb id"
          placeholder="tt1375666 · 27205 · imdb.com/title/…"
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setBad(false);
          }}
          className="min-w-0 flex-1 rounded-xl border border-border bg-secondary px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="tv-focus inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"
        >
          <Play className="size-4" /> Play
        </button>
      </form>

      {bad && (
        <p role="alert" className="mt-2 text-xs text-destructive">
          That is not an id. Paste an IMDb id (<code>tt1375666</code>), a TMDB number
          (<code>27205</code>), or a link to either.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {presets.map((preset) => (
          <button
            key={preset.ref}
            type="button"
            onClick={() => go(preset.ref)}
            className="rounded-full border border-border px-3 py-1 text-[11px] font-semibold"
          >
            {preset.name} · {preset.year} · {preset.ref}
          </button>
        ))}
      </div>
    </section>
  );
}
