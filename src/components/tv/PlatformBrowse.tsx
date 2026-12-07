import { ExternalLink } from "lucide-react";

const platforms = [
  { id: 8, name: "Netflix" },
  { id: 119, name: "Prime Video" },
  { id: 350, name: "Apple TV" },
  { id: 220, name: "JioHotstar" },
  { id: 237, name: "SonyLIV" },
  { id: 232, name: "ZEE5" },
];

export function PlatformBrowse({ kind }: { kind: "movie" | "tv" }) {
  return (
    <section className="catalogue-section space-y-3 px-4 py-4 md:px-12">
      <h2 className="text-lg font-semibold md:text-2xl">Browse platforms</h2>
      <div className="no-scrollbar flex gap-3 overflow-x-auto py-2">
        {platforms.map((platform) => <a key={platform.id} href={`https://www.themoviedb.org/discover/${kind}?with_watch_providers=${platform.id}&watch_region=IN`} target="_blank" rel="noreferrer noopener" className="platform-link tv-focus flex min-h-16 min-w-40 shrink-0 items-center justify-between gap-4 rounded-lg px-5 font-semibold" aria-label={`${platform.name} catalogue on TMDB`}>{platform.name}<ExternalLink className="size-4 text-muted-foreground" /></a>)}
      </div>
    </section>
  );
}