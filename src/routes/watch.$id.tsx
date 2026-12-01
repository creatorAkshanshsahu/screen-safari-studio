import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Play, Pause, RotateCcw, RotateCw, SkipForward, Subtitles, Maximize, ListVideo, Server, RefreshCw, Info, Repeat } from "lucide-react";
import hero from "@/assets/hero.jpg";
import { titles, poster } from "@/lib/catalog";
import { titleRefParts } from "@/lib/vidembed";
import {
  DEFAULT_LANGUAGE,
  LANGUAGES,
  PLAYERS,
  availablePlayers,
  playerNote,
  playerUrl,
  readLanguage,
  resolvePlayer,
  writeLanguage,
  type LangCode,
  type PlayerId,
} from "@/lib/players";
import { clearProgress, handlePlayerMessage, readProgress, writeProgress, type WatchProgress } from "@/lib/watch-progress";
import { LivePlayerContent } from "@/routes/live";

/**
 * `/watch/<something>` is two things in this product.
 *
 * It is the reference site's name for a **live channel** (`/watch/143`), and it is where the movie
 * and series rails have always sent people (`/watch/dune`). Both used to be declared as routes on
 * the same path -- `watch.$id.tsx` and `watch_.$channel.tsx` -- and TanStack resolved the collision
 * silently in favour of the film player. So `/watch/2524` opened a movie, and every shared channel
 * link, every embed's STREAMR mark and every snippet this app prints pointed at the wrong page.
 *
 * A path cannot be two routes, so it is one route that decides from the id: a channel is named by a
 * number (`2524`) or a prefixed key (`tg:0-9-pictures`), a title by a slug. Same rule the catalogue
 * follows, and checkable without a network request.
 */
export function looksLikeLiveChannel(id: string): boolean {
  return /^\d+$/.test(id) || /^(tg|st|jio|xt):/i.test(id);
}

export const Route = createFileRoute("/watch/$id")({
  head: ({ params }) => {
    const id = decodeURIComponent(params.id);
    return looksLikeLiveChannel(id)
      ? {
          meta: [
            { title: `Watch live — ${id} · Streamr` },
            { name: "referrer", content: "no-referrer" },
            { name: "description", content: "Watch this AK TV channel live." },
            { property: "og:title", content: "Watch live — Streamr" },
            { property: "og:description", content: "Watch this AK TV channel live." },
            { property: "og:type", content: "video.other" },
            { name: "twitter:card", content: "summary_large_image" },
          ],
        }
      : {
          meta: [
            { title: "Now Watching — Streamr" },
            { name: "description", content: "Movie and series player with episodes and controls." },
            { property: "og:title", content: "Now Watching — Streamr" },
            { property: "og:description", content: "Movie and series player with episodes and controls." },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
          ],
        };
  },
  /**
   * An episode can arrive as a query, because a shared link carries one better than a path can: this
   * route is one segment, and `tt11198330/2/3` is three. Numeric, or absent -- never NaN in a URL.
   */
  validateSearch: (search: Record<string, unknown>): { season?: number; episode?: number } => {
    const num = (value: unknown): number | undefined => {
      const n = Number(value);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
    };
    const season = num(search['season']);
    const episode = num(search['episode']);
    return { ...(season ? { season } : {}), ...(episode ? { episode } : {}) };
  },
  component: WatchRoute,
});

function WatchRoute() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const decoded = decodeURIComponent(id);
  if (looksLikeLiveChannel(decoded)) return <LivePlayerContent initialChannelId={decoded} />;
  const parts = titleRefParts(decoded);
  if (parts) {
    return (
      <FramedTitle
        id={parts.ref}
        season={search.season ?? parts.season}
        episode={search.episode ?? parts.episode}
      />
    );
  }
  return <PreviewTitle id={decoded} />;
}

/**
 * A film or a show, playing.
 *
 * The id in the path is the whole address: `tt1375666` is a film and `tt11198330/2/3` is an
 * episode, and VidEmbed turns either into a picture. So this page is a frame around that player,
 * with the two things the frame cannot offer: a way back, and a way to pick a season and an
 * episode without leaving.
 *
 * A demo slug -- the invented titles the rails still show -- is not an id, so it falls through to
 * the placeholder below rather than pretending to stream.
 */
export function Player({ id }: { id: string }) {
  const parts = titleRefParts(id);
  if (parts) return <FramedTitle id={parts.ref} season={parts.season} episode={parts.episode} />;
  return <PreviewTitle id={id} />;
}

/**
 * The title, playing — on the server that can play it, in the language asked for.
 *
 * TGVID X is server 1: it takes TMDB ids and, per its documentation, "picks a server and audio track
 * in that language when available; Hindi-dub servers are listed first". VidEmbed is server 2, and it
 * is the only one that accepts a bare IMDb id.
 *
 * The chrome carries the three things the frame cannot: which server, which language, and whether
 * there is a position to resume from.
 */
export function FramedTitle({ id, season, episode }: { id: string; season?: number | undefined; episode?: number | undefined }) {
  const can = availablePlayers(id);
  const [player, setPlayer] = useState<PlayerId>(() => resolvePlayer(id, null) ?? "vidembed");
  const [lang, setLang] = useState<LangCode>(DEFAULT_LANGUAGE);
  const [s, setS] = useState<number | null>(season ?? null);
  const [e, setE] = useState<number | null>(episode ?? null);
  const [resume, setResume] = useState<WatchProgress | null>(null);

  useEffect(() => {
    setLang(readLanguage());
  }, []);

  useEffect(() => {
    setResume(readProgress(id, s, e));
  }, [id, s, e]);

  // The embed's own events, kept as a position so this app can offer it back.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      handlePlayerMessage(event.data, (ref, seconds, duration, sN, eN) => writeProgress(ref, seconds, duration, sN, eN));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const src = playerUrl(id, player, {
    season: s ?? undefined,
    episode: e ?? undefined,
    lang,
    startAt: resume && resume.seconds > 30 ? resume.seconds : undefined,
  });

  const choose = (next: PlayerId) => {
    setPlayer(next);
    if (next === "tgvidx") setLang(writeLanguageAndReturn(lang));
  };

  return (
    <main className="relative flex h-screen w-full flex-col overflow-hidden bg-black">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 md:px-6">
        <Link to="/movies" aria-label="Back" className="glass rounded-full p-2">
          <ArrowLeft className="size-4" />
        </Link>
        <p className="font-display text-sm font-bold md:text-base">{id}</p>
        <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
          {s ? `S${s} · E${e ?? 1}` : "film"}
        </span>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {can.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => choose(option)}
              aria-pressed={player === option}
              data-testid={`server-${option}`}
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                player === option ? "bg-primary text-primary-foreground" : "glass text-muted-foreground"
              }`}
            >
              {PLAYERS.find((p) => p.id === option)?.label ?? option}
            </button>
          ))}
          <label className="sr-only" htmlFor="lang">Audio</label>
          <select
            id="lang"
            aria-label="Audio language"
            value={lang}
            onChange={(ev) => {
              const next = ev.target.value as LangCode;
              setLang(next);
              writeLanguage(next);
            }}
            className="rounded-lg border border-border bg-secondary px-2 py-1 text-xs"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="season">Season</label>
          <input
            id="season"
            aria-label="Season"
            type="number"
            min={1}
            placeholder="S"
            value={s ?? ""}
            onChange={(ev) => {
              const n = Number(ev.target.value);
              setS(Number.isFinite(n) && n > 0 ? n : null);
              if (!e && n > 0) setE(1);
            }}
            className="w-14 rounded-lg border border-border bg-secondary px-2 py-1 text-xs"
          />
          <label className="sr-only" htmlFor="episode">Episode</label>
          <input
            id="episode"
            aria-label="Episode"
            type="number"
            min={1}
            placeholder="E"
            value={e ?? ""}
            onChange={(ev) => {
              const n = Number(ev.target.value);
              setE(Number.isFinite(n) && n > 0 ? n : null);
              if (!s && n > 0) setS(1);
            }}
            className="w-14 rounded-lg border border-border bg-secondary px-2 py-1 text-xs"
          />
        </div>
      </div>

      {resume && resume.seconds > 30 && (
        <div className="mx-3 mb-2 flex items-center gap-2 rounded-xl border border-border bg-secondary/60 px-3 py-1.5 text-[11px] md:mx-6">
          <RotateCcw className="size-3" />
          <span>Resuming at {formatClock(resume.seconds)}</span>
          <button
            type="button"
            onClick={() => {
              clearProgress(id, s, e);
              setResume(null);
            }}
            className="ml-auto rounded-full border border-border px-2 py-0.5 font-bold"
          >
            Start over
          </button>
        </div>
      )}

      {src ? (
        <iframe
          key={`${player}-${s ?? "film"}-${e ?? 1}-${lang}`}
          data-testid="title-frame"
          src={src}
          title={`Play ${id}`}
          className="min-h-0 w-full flex-1 border-0 bg-black"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
          No server here can play <span className="mx-1 font-bold">{id}</span>. TGVID X needs a TMDB id
          (<code>tmdb:1726</code>); VidEmbed takes an IMDb one (<code>tt1375666</code>).
        </div>
      )}

      <p className="px-3 py-1.5 text-[11px] text-muted-foreground md:px-6">
        {playerNote(player)} · {lang === "hi" ? "Hindi first" : `${LANGUAGES.find((l) => l.code === lang)?.label ?? lang} first`} ·{" "}
        <a href={src ?? "#"} target="_blank" rel="noreferrer noopener" className="underline">
          Open standalone
        </a>
      </p>
    </main>
  );
}

function writeLanguageAndReturn(lang: LangCode): LangCode {
  writeLanguage(lang);
  return lang;
}

function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** A demo title: real chrome, no stream, and the honest reason why. */
export function PreviewTitle({ id }: { id: string }) {
  const t = titles.find((x) => x.id === id) ?? titles[0];
  const [playing, setPlaying] = useState(true);
  const [eps, setEps] = useState(false);
  if (!t) return null;
  const pct = t.progress ?? 35;
  return (
    <main className="relative h-screen w-full overflow-hidden bg-scrim">
      <img src={hero} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="bg-player-scrim absolute inset-0" />
      <div className="absolute inset-x-0 top-0 flex items-center gap-3 p-4 md:p-10">
        <Link to="/" aria-label="Back" className="glass rounded-full p-2.5"><ArrowLeft className="size-5" /></Link>
        <div>
          <p className="font-display text-lg font-bold md:text-2xl">{t.name}</p>
          <p className="text-xs text-muted-foreground md:text-sm">A preview tile — not a stream</p>
        </div>
      </div>
      <div className="absolute left-lg right-lg top-24 mx-auto max-w-xl rounded-xl border border-border bg-scrim/70 p-4 text-center text-sm md:top-32">
        <p className="font-bold">This tile is a placeholder.</p>
        <p className="mt-1 text-muted-foreground">
          Films and shows play from an id: open <Link to="/movies" className="underline">Movies</Link> or{" "}
          <Link to="/series" className="underline">Series</Link> and enter a TMDB or IMDb id, or pick a preset.
        </p>
      </div>
      <div className="absolute inset-0 flex items-center justify-center gap-8 md:gap-16">
        <Button variant="secondary" aria-label="Back 10s" className="glass rounded-full p-3 md:p-4"><RotateCcw className="size-6 md:size-8" /></Button>
        <Button variant="secondary" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)} className="tv-focus rounded-full bg-primary p-5 text-primary-foreground md:p-7">
          {playing ? <Pause className="size-8 fill-current md:size-10" /> : <Play className="size-8 fill-current md:size-10" />}
        </Button>
        <Button variant="secondary" aria-label="Forward 10s" className="glass rounded-full p-3 md:p-4"><RotateCw className="size-6 md:size-8" /></Button>
      </div>
      {eps && t.kind === "series" && (
        <div className="no-scrollbar absolute inset-x-0 bottom-36 flex gap-3 overflow-x-auto px-4 md:px-10">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} tabIndex={0} className="tv-focus glass w-56 shrink-0 overflow-hidden rounded-xl">
              <div className="aspect-video" style={{ background: poster(t.hue + n * 15) }} />
              <div className="p-3"><p className="text-sm font-bold">E{n} · Episode {n}</p><p className="text-xs text-muted-foreground">48m</p></div>
            </div>
          ))}
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 space-y-4 p-4 md:p-10">
        <div className="flex items-center gap-3 text-xs md:text-sm">
          <span>{Math.round(pct * 1.3)}:12</span>
          <div className="relative h-1.5 flex-1 rounded-full bg-secondary">
            <div className="h-full rounded-full bg-live" style={{ width: `${pct}%` }} />
            <div className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" style={{ left: `${pct}%` }} />
          </div>
          <span className="text-muted-foreground">2:14:00</span>
        </div>
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-2 md:gap-3">
          {t.kind === "series" && (
            <Button variant="secondary" className="tv-focus glass inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold md:px-6 md:py-3 md:text-base" onClick={() => setEps(!eps)}><ListVideo className="size-4" /> Episodes</Button>
          )}
          <Button variant="secondary" aria-label="Fullscreen" className="tv-focus glass shrink-0 rounded-xl p-3"><Maximize className="size-4" /></Button>
        </div>
      </div>
    </main>
  );
}
