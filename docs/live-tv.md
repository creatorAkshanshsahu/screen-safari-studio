# Live TV: TG TV's channels, TG TV's player

The live side of this app used to be a client for somebody's Stalker portal: a handshake, four
authentication shapes tried in order, a per-device identity, and a catalogue that mostly came back
empty. It is now a channel list plus an iframe.

## What we call, and what it gives

Documentation: <https://livetgtv.lovable.app/docs> — open, CORS-enabled, no API key.

```
GET https://livetgtv.lovable.app/api/public/channels?lang=hindi&category=Movies&q=sony
```

```json
{
  "count": 1330,
  "languages": ["Hindi"],
  "categories": ["Animation", "Business", "Movies", "News", "Sports", "…"],
  "channels": [
    {
      "id": "jo-165",
      "name": "Zee Cinema HD",
      "category": "Movies",
      "language": "Hindi",
      "logo": "https://img.media.jio.com/tvpimages/76/6/300330_…jpg",
      "embed": "https://livetgtv.lovable.app/embed/jo-165",
      "watch": "https://livetgtv.lovable.app/watch/jo-165"
    }
  ]
}
```

The browser calls this **directly** — CORS is enabled, so our server does not need to be in the
middle. One request per language, then filtering and name search happen in the page.

## Playing a channel

```
https://livetgtv.lovable.app/embed/{id}?colour=e11d2e
```

`colour` is their documented accent parameter (six hex digits, no `#`); the app passes its own so the
borrowed player does not look like a different product. Selecting a channel starts it — the first
channel of a language starts as soon as the list arrives, so the page is never "pick something and
then press play".

## What is honest about it

- **The player is theirs.** The page says so, and offers "Open on TG TV".
- **Streams are geo-restricted to India** by the upstream CDN (their documentation, not our guess).
  From outside India the list still loads and their resolver returns channels without playable
  sources; inside India it plays.
- **No portal, no MAC, no auth sweep.** `maxTV` and `fusion4k` remain in the codebase for the pages
  that name them, but no page in the navigation depends on them any more.
