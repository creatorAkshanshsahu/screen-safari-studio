import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import logoMark from "@/assets/streamr-glass-logo.png";
import { NavSearch } from "@/components/tv/NavSearch";
import { DEFAULT_LANGUAGE, LANGUAGES, readLanguage, writeLanguage, type LangCode } from "@/lib/players";

const tabs = [
  { to: "/", label: "Home" },
  { to: "/movies", label: "Movies" },
  { to: "/series", label: "Series" },
  { to: "/upcoming", label: "Upcoming" },
  { to: "/live", label: "Live TV" },
] as const;

/**
 * The bar at the top of every page: where you are, how to find something, and which language the
 * player should speak. The films site's own furniture, in this app's colours.
 */
export function TopNav() {
  const [lang, setLang] = useState<LangCode>(DEFAULT_LANGUAGE);

  useEffect(() => {
    setLang(readLanguage());
  }, []);

  return (
    <header className="glass fixed inset-x-0 top-0 z-40 flex flex-wrap items-center gap-3 px-4 py-3 md:flex-nowrap md:px-10 md:py-4">
      <Link to="/" className="flex shrink-0 items-center gap-2.5">
        <img src={logoMark} alt="STREAMR logo" width={1024} height={1024} loading="lazy" className="size-8 shrink-0 md:size-9" />
        <span className="flex flex-col"><span className="font-display text-xl font-bold md:text-2xl">STREAMR</span><span className="text-[9px] text-muted-foreground">by Akshansh Sahu</span></span>
      </Link>

      <nav className="glass no-scrollbar order-3 flex w-full gap-1 overflow-x-auto rounded-full p-1 md:order-none md:mx-4 md:w-auto">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            activeOptions={{ exact: tab.to === "/" }}
            className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition hover:text-foreground md:px-4 md:py-2"
            activeProps={{ className: "bg-primary !text-primary-foreground" }}
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <label htmlFor="audio-language" className="sr-only">Audio language</label>
        <select
          id="audio-language"
          aria-label="Audio language"
          value={lang}
          onChange={(event) => {
            const next = event.target.value as LangCode;
            setLang(next);
            writeLanguage(next);
          }}
          className="glass rounded-full px-3 py-2 text-xs font-semibold outline-none md:text-sm"
        >
          {LANGUAGES.map((option) => (
            <option key={option.code} value={option.code} className="bg-background text-foreground">
              {option.label}
            </option>
          ))}
        </select>
        <NavSearch />
      </div>
    </header>
  );
}
