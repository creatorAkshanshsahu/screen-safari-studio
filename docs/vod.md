# Movies, series, anime and drama

## Catalogue sources

The browser calls only our same-origin `/api/vod/*` routes. The server does the upstream requests and caches JSON for 15 minutes, so a browser CORS failure cannot make the catalogue disappear.

| Catalogue            | Primary data                                         | Fallback                                             |
| -------------------- | ---------------------------------------------------- | ---------------------------------------------------- |
| Movies               | `https://embed.theogpiratebot.online/api/v1/catalog` | TMDB public discover pages, then bundled movie rails |
| Series, anime, drama | TVMaze's free public JSON catalogue                  | bundled movie rails remain visible on Home           |

The pirate catalogue is normalized from its JSON payload into title, TMDB/IMDb reference, release year, synopsis, rating, genre, poster and backdrop fields when provided. TVMaze supplies show names, genres, years, posters, summaries, ratings and IMDb references. Anime/drama items are given title slugs for their documented embed routes. No OMDb key or user credentials are needed.

## API routes

```text
GET /api/vod/catalogue?kind=movie
GET /api/vod/catalogue?kind=tv
GET /api/vod/catalogue?kind=anime
GET /api/vod/catalogue?kind=drama
GET /api/vod/trending?kind=movie
GET /api/vod/most-watched?kind=movie
GET /api/vod/new-releases?kind=movie
GET /api/vod/upcoming?kind=movie
GET /api/vod/search?q=one%20piece
```

`/api/vod/catalogue` returns genre rails when source metadata has genres, plus an all-titles rail. Movies without genre metadata still appear in **All Movies** and in the ranked catalogue rail; the public TMDB pages are a no-key fallback for genre categories. The bundled sample rails keep the Home screen populated if upstream sources fail. `most-watched` is a popularity/rating-ranked catalogue rail; upstream services do not expose verified play counts to this app.

Release dates are filtered into **New Releases** (released) and **Coming Soon** (future) where the source provides dates. Recently viewed is a local, per-browser history stored as `streamr.recent.v1`; it is never sent to the catalogue services.

## Playback endpoints

The visible player controls are always **Server 1** and **Server 2**. Provider names and media IDs are not printed in the player chrome; IDs are carried in the watch route and provider request.

### Movies and TV

```text
https://player.autoembed.app/embed/movie/{tmdb-or-imdb-id}?server=1|2
https://player.autoembed.app/embed/tv/{tmdb-or-imdb-id}/{season}/{episode}?server=1|2
```

IMDb references keep the required `tt` prefix. TMDB references have the app's `tmdb:` prefix stripped before they are sent to the embed.

### Anime

```text
https://anime.autoembed.cc/embed/{title-slug}-episode-{episode}
```

### Drama

```text
https://drama.autoembed.cc/embed/{title-slug}-episode-{episode}?server=3|4
```

The anime/drama catalogue uses the show title and year to build a readable slug. Episode selection starts at episode 1 and can be changed in the player controls.

## Home screen

Home contains the featured title, Most Watched, New Releases, Recently Viewed, movie genre rails, all series, anime and drama categories, and Coming Soon when release dates are available. Posters and the hero backdrop/synopsis/rating come from the catalogue data; cards remain clickable when a title has no poster.
