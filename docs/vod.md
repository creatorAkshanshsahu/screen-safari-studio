# Films and shows: two documented players, one catalogue

Everything on this page is somebody else's contract, written down by them and followed here. No
scraping of players, no guessed parameters.

## The players

### TGVID X — server 1 (the default)

Documentation: <https://tgvidx.lovable.app/docs>

```
https://tgvidx.lovable.app/embed/movie/{tmdbId}
https://tgvidx.lovable.app/embed/tv/{tmdbId}/{season}/{episode}
```

Parameters this app uses, all from that page:

| Parameter | What we send | Why |
|---|---|---|
| `color` | `e11d2e` | the app's accent |
| `lang` | `hi` by default | "Preferred audio language… picks a server and audio track in that language when available; Hindi-dub servers are listed first" |
| `t` | seconds | resume: "Start the video at a specific time" |

TGVID X takes **TMDB ids only**. It also posts playback events
(`{ type: "TGFLIX_EVENT", event: "timeupdate", tmdbId, currentTime, duration }`) to the page that
frames it, which is how **Resume** and *Start over* work here: the position is kept per title and per
episode under `streamr.watch.v1.<ref>[:s<s>e<e>]`, and the next open sends `?t=`.

### VidEmbed — server 2

Documentation: <https://vidembed.sumanonline.com/auto>

```
https://vidembed.sumanonline.com/auto?type=movie|tv&id={tmdb|imdb}&embed=1&brand=Streamr&color=…
```

It takes a **TMDB id or an IMDb id**, which is the reason it stays: a title known only as `tt1375666`
can play here and nowhere else. It has no language parameter — checked, not assumed: `lang`,
`language`, `audio` and `audio=hi` are all ignored, so the audio menu inside its own player is the
only switch, and it only lists what the file carries.

### Choosing between them

`availablePlayers(ref)` decides, and the page never makes a viewer find out by clicking:

| title id | servers | default |
|---|---|---|
| `tmdb:1726` | TGVID X, VidEmbed | TGVID X |
| `tt1375666` | VidEmbed | VidEmbed |

## The catalogue

The home page shows **films by category**, one rail per genre, every poster a link to
`/watch/tmdb-<id>`.

```
GET /api/vod/catalogue?genres=28,35&kind=movie
```

```json
{
  "ok": true,
  "kind": "movie",
  "source": "tmdb",
  "rails": [{ "id": "28", "label": "Action", "items": [{ "id": "tmdb:1726", "name": "Iron Man", "year": 2008, "poster": "https://media.themoviedb.org/t/p/w500/…jpg", "kind": "movie" }] }]
}
```

- **Read on the server**, because themoviedb.org sends no CORS headers and a browser cannot read it.
  `src/lib/vod-gateway.ts` fetches `https://www.themoviedb.org/discover/{kind}?with_genres={id}&sort_by=vote_count.desc`,
  parses the cards, and caches each genre for six hours.
- **No API key.** The public website is the catalogue; asking the person who runs this app to create
  a TMDB key would be asking them to do something they have said they cannot do.
- **Never empty.** If TMDB refuses, the rails come from the ids bundled in
  `src/lib/vod-catalogue.ts` — every one of them lifted from a page this project actually fetched —
  and `source` says `bundle` so the page can be honest about it.
- Genres: Action `28`, Comedy `35`, Sci-Fi `878`, Horror `27`, Animation `16`, Drama `18`, Crime `80`,
  Romance `10749`.

## Finding something

Searching is **by name**, never by id:

```
GET /api/vod/search?q=one%20piece
```

The server reads TMDB's own search page and returns titles with posters, years and kinds. Nothing on
screen ever prints a TMDB or IMDb id: the id is how the *player* addresses a title, so it lives in the
address bar and in `/api` responses, not in a field somebody has to read.

The other two lists a streaming site needs are the same shape:

| Endpoint | Rail |
|---|---|
| `/api/vod/trending?kind=movie\|tv` | what the site calls popular |
| `/api/vod/upcoming?kind=movie\|tv` | what the site calls coming soon |

## Paths

| Path | Meaning |
|---|---|
| `/watch/tmdb-1726` | a film, by TMDB id |
| `/watch/tmdb-94605?season=2&episode=3` | an episode |
| `/watch/tt1375666` | a title known only by IMDb id (VidEmbed) |
| `/watch/2524` | **a live channel** — a bare number is never a film |

`tmdb:1726` and `tmdb-1726` are the same id: the colon form is canonical in memory, the hyphen form in
paths, because a route segment escapes a colon (`tmdb%3A1726`) and that reads badly in a link.
