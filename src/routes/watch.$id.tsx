import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { recalledTitle, serialTitle } from "@/lib/title-display";
import type { CatalogueTitle } from "@/lib/vod-catalogue";
import logoMark from "@/assets/streamr-glass-logo.png";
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
  const serial = /^(anime|drama):/.test(id);
  const [player, setPlayer] = useState<PlayerId>(() => resolvePlayer(id, null) ?? "vidembed");
  const [lang, setLang] = useState<LangCode>(DEFAULT_LANGUAGE);
  const [s, setS] = useState<number | null>(season ?? (serial ? 1 : null));
  const [e, setE] = useState<number | null>(episode ?? (serial ? 1 : null));
  const [resume, setResume] = useState<WatchProgress | null>(null);
  const [title, setTitle] = useState<CatalogueTitle | null>(null);
  const [retry, setRetry] = useState(0);
  const [server, setServer] = useState(1);
  const [details, setDetails] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const frame = useRef<HTMLIFrameElement>(null);
  const src = playerUrl(id, player, {
    season: s ?? undefined, episode: e ?? undefined, lang, server,
    startAt: resume && resume.seconds > 30 ? resume.seconds : undefined,
  });

  useEffect(() => { setLang(readLanguage()); }, []);
  useEffect(() => {
    setS(season ?? (serial ? 1 : null));
    setE(episode ?? (serial ? 1 : null));
    setPlayer(resolvePlayer(id, null) ?? "vidembed");
    setTitle(recalledTitle(id));
    let cancelled = false;
    if (!serial && !recalledTitle(id)) {
      void fetch(`/api/vod/catalogue?kind=${season ? "tv" : "movie"}`)
        .then((response) => response.json())
        .then((data: { rails?: Array<{ items: CatalogueTitle[] }> }) => {
          const found = data.rails?.flatMap((rail) => rail.items).find((item) => item.id === id);
          if (!cancelled && found) setTitle(found);
        }).catch(() => {});
    }
    return () => { cancelled = true; };
  }, [id, season, episode, serial]);
  useEffect(() => { setResume(readProgress(id, s, e)); }, [id, s, e]);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!src || event.origin !== new URL(src).origin || event.source !== frame.current?.contentWindow) return;
      handlePlayerMessage(event.data, (ref, seconds, duration) => {
        if (ref === id) writeProgress(ref, seconds, duration, s, e);
      });
      if (player === "tgvidx" && autoNext && s && event.data?.type === "TGFLIX_EVENT" && event.data?.event === "ended") {
        setE((current) => (current ?? 1) + 1);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [src, id, s, e, player, autoNext]);

  const name = title?.name ?? (serial ? serialTitle(id) : "Now watching");
  const fullScreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.querySelector("main")?.requestFullscreen();
    } catch { /* The embedded player still offers its own fullscreen control. */ }
  };

  return (
    <main className="relative flex min-h-svh w-full flex-col bg-scrim md:h-svh">
      <header className="title-player-header relative z-10 flex flex-wrap items-center gap-3 border-b border-border px-4 py-4 md:px-8">
        <Button asChild variant="player" size="playerIcon"><Link to={s ? "/series" : "/movies"} aria-label="Back"><ArrowLeft /></Link></Button>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-accent">STREAMR · {serial ? id.split(":")[0]?.toUpperCase() : s ? "SERIES" : "MOVIE"}</p>
          <h1 className="break-words font-display text-xl font-bold md:text-3xl">{name}</h1>
          <p className="text-xs text-muted-foreground">{s ? `Season ${s} · Episode ${e ?? 1}` : title?.year ?? "Cinema"}</p>
        </div>
        <img src={logoMark} alt="STREAMR" className="size-10 rounded-lg md:size-12" />
        <span className="hidden text-xs text-muted-foreground md:block">by Akshansh Sahu</span>
      </header>
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-3 md:px-8" aria-label="Playback sources">
        <Server className="size-4 shrink-0 text-accent" />
        {can.map((option) => (
          <Button key={option} variant={player === option ? "default" : "player"} onClick={() => setPlayer(option)} aria-pressed={player === option} data-testid={`server-${option}`}>
            {PLAYERS.find((entry) => entry.id === option)?.label ?? option}
          </Button>
        ))}
        {(player === "autoembed" || serial) && <select aria-label="Default server" value={server} onChange={(event) => setServer(Number(event.target.value))} className="rounded-md border border-border bg-secondary px-3 py-2 text-sm">{[1,2,3,4].map((n) => <option key={n} value={n}>Server {n}</option>)}</select>}
      </div>
      {resume && resume.seconds > 30 && (
        <div className="mx-4 mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground md:mx-8">
          <RotateCcw className="size-4" /><span>Resuming at {formatClock(resume.seconds)}</span>
          <Button variant="ghost" size="sm" onClick={() => { clearProgress(id, s, e); setResume(null); setRetry((n) => n + 1); }}>Start over</Button>
        </div>
      )}
      <div className="relative aspect-video min-h-0 w-full flex-1 bg-scrim md:aspect-auto">
        {src ? <iframe ref={frame} key={`${player}-${s}-${e}-${lang}-${server}-${retry}`} data-testid="title-frame" src={src} title={`Play ${name}`} className="absolute inset-0 h-full w-full border-0 bg-scrim" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="no-referrer" /> : <p className="p-6 text-center text-muted-foreground">No compatible source is available for this title.</p>}
      </div>
      <footer className="title-player-toolbar px-4 py-4 md:px-8">
        <div className="no-scrollbar flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs"><Subtitles className="size-4 text-accent" />Audio
            <select aria-label="Audio language" value={lang} onChange={(event) => { const next = event.target.value as LangCode; setLang(next); writeLanguage(next); }} className="rounded-md border border-border bg-secondary px-2 py-2">{LANGUAGES.map((entry) => <option key={entry.code} value={entry.code}>{entry.label}</option>)}</select>
          </label>
          {!serial && <label className="flex items-center gap-2 text-xs">Season<input aria-label="Season" type="number" min={1} placeholder="S" value={s ?? ""} onChange={(event) => { const n = Math.floor(Number(event.target.value)); setS(n > 0 ? n : null); if (!e && n > 0) setE(1); }} className="w-16 rounded-md border border-border bg-secondary px-2 py-2" /></label>}
          <label className="flex items-center gap-2 text-xs">Episode<input aria-label="Episode" type="number" min={1} placeholder="E" value={e ?? ""} onChange={(event) => { const n = Math.floor(Number(event.target.value)); setE(n > 0 ? n : null); if (!s && n > 0) setS(1); }} className="w-16 rounded-md border border-border bg-secondary px-2 py-2" /></label>
          {s && <Button variant="default" onClick={() => setE((current) => (current ?? 1) + 1)}><SkipForward />Next episode</Button>}
          {s && player === "tgvidx" && <Button variant="player" aria-pressed={autoNext} onClick={() => setAutoNext(!autoNext)}><Repeat />Auto next: {autoNext ? "On" : "Off"}</Button>}
          <Button variant="player" onClick={() => setRetry((n) => n + 1)}><RefreshCw />Retry</Button>
          <Button variant="player" aria-expanded={details} onClick={() => setDetails(!details)}><Info />Playback details</Button>
          <Button variant="player" size="playerIcon" aria-label="Fullscreen" onClick={() => void fullScreen()}><Maximize /></Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{playerNote(player)} · {player === "tgvidx" ? `${LANGUAGES.find((entry) => entry.code === lang)?.label ?? lang} first` : "Audio & subtitles in player"}{src && <> · <a href={src} target="_blank" rel="noreferrer noopener" className="underline">Open standalone</a></>}</p>
        {details && <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground"><p>{id} · {PLAYERS.find((entry) => entry.id === player)?.label}</p><p>Availability and subtitle tracks depend on the selected source.</p></div>}
      </footer>
    </main>
  );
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
