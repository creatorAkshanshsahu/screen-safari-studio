import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Radio, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Chips } from "@/components/tv/Chips";
import { TopNav } from "@/components/tv/TopNav";
import {
  DEFAULT_TG_LANGUAGE,
  TG_LANGUAGES,
  TG_TV_BASE,
  channelsEndpoint,
  inCategory,
  matchingChannels,
  normalizeChannels,
  tgEmbedUrl,
  type TgCatalogue,
  type TgChannel,
} from "@/lib/tg-tv";

/**
 * Browse TG TV's public channel list and open its player in an embed. A listed channel does not
 * guarantee a currently available stream; the upstream provider controls availability and
 * geo-restrictions. The standalone link remains available if the embedded player does not load.
 */
export const Route = createFileRoute("/channels")({
  head: () => ({
    meta: [
      { title: "Live TV — Streamr" },
      {
        name: "description",
        content: "Browse live channels and open them through the TG TV player.",
      },
      { property: "og:title", content: "Live TV — Streamr" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: ChannelsPage,
});

export function ChannelsPage() {
  const [lang, setLang] = useState(DEFAULT_TG_LANGUAGE);
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [catalogue, setCatalogue] = useState<TgCatalogue>({
    count: 0,
    categories: [],
    channels: [],
  });
  const [current, setCurrent] = useState<TgChannel | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    let cancelled = false;
    setState("loading");
    void (async () => {
      try {
        const response = await fetch(channelsEndpoint({ lang }), { cache: "no-store" });
        const body: unknown = await response.json();
        if (cancelled) return;
        const next = normalizeChannels(body);
        setCatalogue(next);
        setState(next.channels.length > 0 ? "ready" : "failed");
        setCategory(null);
        setCurrent((held) =>
          held && next.channels.some((c) => c.id === held.id) ? held : (next.channels[0] ?? null),
        );
      } catch {
        if (!cancelled) setState("failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lang]);

  const channels = useMemo(() => {
    const byCategory = inCategory(catalogue, category);
    return matchingChannels(byCategory, query);
  }, [catalogue, category, query]);

  return (
    <main className="min-h-screen pb-16">
      <TopNav />
      <div className="h-20 md:h-28" />

      <header className="flex flex-wrap items-end justify-between gap-3 px-4 md:px-12">
        <div>
          <h1 className="font-display text-2xl font-black md:text-4xl">Live TV</h1>
          <p className="mt-1 text-xs text-muted-foreground md:text-sm">
            {state === "loading"
              ? "Reading the channel list…"
              : state === "failed"
                ? "The channel list did not answer. Try another language."
                : `${catalogue.count} ${TG_LANGUAGES.find((l) => l.value === lang)?.label ?? ""} channels · TG TV player`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="channel-search" className="sr-only">
            Find a channel
          </label>
          <div className="glass flex items-center gap-2 rounded-full px-3 py-2">
            <Search className="size-4 text-muted-foreground" />
            <input
              id="channel-search"
              aria-label="Find a channel"
              placeholder="Find a channel"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-36 bg-transparent text-sm outline-none placeholder:text-muted-foreground md:w-56"
            />
          </div>
        </div>
      </header>

      <Chips label="Language" value={lang} onChange={setLang} options={TG_LANGUAGES} />
      <Chips
        label="Category"
        value={category ?? ""}
        onChange={(next) => setCategory(next || null)}
        options={[
          { value: "", label: "All" },
          ...catalogue.categories.map((name) => ({ value: name, label: name })),
        ]}
      />

      <div className="space-y-4 px-0 pt-2">
        {current && (
          <section className="px-4 md:px-12" data-testid="channel-player">
            <div className="overflow-hidden rounded-2xl border border-border bg-black">
              <div className="relative" style={{ paddingTop: "56.25%" }}>
                <iframe
                  key={current.id}
                  data-testid="channel-frame"
                  src={tgEmbedUrl(current.id)}
                  title={current.name}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    border: 0,
                  }}
                  allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Radio className="size-4 text-live" />
              <span className="font-bold text-foreground">{current.name}</span>
              <span>· {current.category}</span>
              <a
                href={`${TG_TV_BASE}/watch/${current.id}`}
                target="_blank"
                rel="noreferrer noopener"
                className="ml-auto inline-flex items-center gap-1 underline"
              >
                Open on TG TV <ExternalLink className="size-3" />
              </a>
            </p>
          </section>
        )}

        <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:grid-cols-5 md:gap-4 md:px-12">
          {channels.slice(0, 150).map((channel) => (
            <button
              key={channel.id}
              type="button"
              onClick={() => setCurrent(channel)}
              aria-pressed={current?.id === channel.id}
              data-testid="channel-card"
              className={`glass flex items-center gap-3 rounded-xl p-2 text-left transition ${
                current?.id === channel.id ? "ring-2 ring-primary" : "hover:bg-secondary/60"
              }`}
            >
              <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-black/40">
                {channel.logo ? (
                  <img
                    src={channel.logo}
                    alt=""
                    loading="lazy"
                    className="max-h-10 max-w-10 object-contain"
                  />
                ) : (
                  <Radio className="size-5 text-muted-foreground" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold md:text-sm">{channel.name}</span>
                <span className="block truncate text-[10px] text-muted-foreground">
                  {channel.category}
                </span>
              </span>
            </button>
          ))}
        </div>
        {state === "ready" && channels.length === 0 && (
          <p className="px-4 text-sm text-muted-foreground md:px-12">
            No channel matches that name here.
          </p>
        )}
      </div>
    </main>
  );
}
