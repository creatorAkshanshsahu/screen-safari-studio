/**
 * Live TV, borrowed properly.
 *
 * TG TV publishes an open, CORS-enabled API and a player page per channel:
 *
 *   GET https://livetgtv.lovable.app/api/public/channels?lang=hindi&category=Movies&q=sony
 *   → { count, categories[], channels[{ id, name, category, language, logo, embed, watch }] }
 *
 * It carries **1330 Hindi channels** with logos. Its embed endpoint lets this app open the provider's
 * player without a MAC address, handshake or token sweep. The directory response does not guarantee
 * that every upstream stream is currently available or playable in every region.
 *
 *   https://livetgtv.lovable.app/embed/{id}?colour=%23e11d2e
 *
 * So the live side stops being a client for somebody's Stalker portal and becomes a catalogue of
 * channels plus somebody else's player — the same shape as the film side, and the same honesty: the
 * page says whose player it is.
 *
 * Note from their docs, kept here because it explains most "not playing" reports: "Streams are
 * geo-restricted to India by the upstream CDN."
 */

export const TG_TV_BASE = "https://livetgtv.lovable.app";

export interface TgChannel {
  id: string;
  name: string;
  category: string;
  language?: string;
  logo: string;
  embed: string;
  watch: string;
}

export interface TgCatalogue {
  count: number;
  categories: string[];
  channels: TgChannel[];
}

/** Languages their API accepts, in the order this app cares: Hindi first, as asked. */
export const TG_LANGUAGES: Array<{ value: string; label: string }> = [
  { value: "hindi", label: "Hindi" },
  { value: "tamil", label: "Tamil" },
  { value: "telugu", label: "Telugu" },
  { value: "english", label: "English" },
  { value: "", label: "All" },
];

export const DEFAULT_TG_LANGUAGE = "hindi";

export function channelsEndpoint(
  options: { lang?: string; category?: string; q?: string } = {},
): string {
  const url = new URL(`${TG_TV_BASE}/api/public/channels`);
  if (options.lang) url.searchParams.set("lang", options.lang);
  if (options.category) url.searchParams.set("category", options.category);
  if (options.q) url.searchParams.set("q", options.q);
  return url.toString();
}

/**
 * The player for one channel. `colour` is their documented accent parameter; the app's accent is
 * passed so the borrowed player does not look like a different product.
 */
export function tgEmbedUrl(id: string, options: { colour?: string } = {}): string {
  const url = new URL(`${TG_TV_BASE}/embed/${encodeURIComponent(id)}`);
  const colour = (options.colour ?? "#e11d2e").replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(colour)) url.searchParams.set("colour", colour);
  return url.toString();
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Their JSON, made safe to render: nothing here trusts a field to exist. */
export function normalizeChannels(json: unknown): TgCatalogue {
  const body = (json ?? {}) as Record<string, unknown>;
  const rawChannels = Array.isArray(body["channels"]) ? (body["channels"] as unknown[]) : [];
  const channels: TgChannel[] = [];
  for (const raw of rawChannels) {
    const entry = (raw ?? {}) as Record<string, unknown>;
    const id = asString(entry["id"]);
    const name = asString(entry["name"]);
    if (!id || !name) continue;
    channels.push({
      id,
      name,
      category: asString(entry["category"]) || "Other",
      ...(asString(entry["language"]) ? { language: asString(entry["language"]) } : {}),
      logo: asString(entry["logo"]),
      embed: asString(entry["embed"]) || tgEmbedUrl(id),
      watch: asString(entry["watch"]) || `${TG_TV_BASE}/watch/${id}`,
    });
  }
  const categories = Array.isArray(body["categories"])
    ? (body["categories"] as unknown[]).map(asString).filter(Boolean)
    : [...new Set(channels.map((c) => c.category))].sort();
  const count = typeof body["count"] === "number" ? body["count"] : channels.length;
  return { count, categories, channels };
}

/** Channels in a category, in the order the API gave them. */
export function inCategory(catalogue: TgCatalogue, category: string | null): TgChannel[] {
  if (!category) return catalogue.channels;
  return catalogue.channels.filter((channel) => channel.category === category);
}

/** A name search done here, for when the list is already loaded and a round trip would be silly. */
export function matchingChannels(channels: TgChannel[], query: string): TgChannel[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return channels;
  return channels.filter((channel) => channel.name.toLowerCase().includes(needle));
}
