import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ChannelsPage } from "@/routes/channels";
import {
  DEFAULT_TG_LANGUAGE,
  channelsEndpoint,
  inCategory,
  matchingChannels,
  normalizeChannels,
  tgEmbedUrl,
} from "@/lib/tg-tv";

/**
 * "embed this so our channel will play at once."
 *
 * TG TV publishes an open, CORS-enabled API and a player page per channel. That replaces the whole
 * live side of this app: no portal handshake, no MAC address, no sweep of four authentication
 * shapes. One list, one iframe, one click.
 */

const CHANNELS = {
  count: 3,
  languages: ["Hindi"],
  categories: ["Entertainment", "Movies", "News"],
  channels: [
    {
      id: "sl-sony-hd",
      name: "SET HD",
      category: "Entertainment",
      language: "Hindi",
      logo: "https://img/sony.png",
      embed: "https://livetgtv.lovable.app/embed/sl-sony-hd",
      watch: "",
    },
    {
      id: "jo-165",
      name: "Zee Cinema HD",
      category: "Movies",
      language: "Hindi",
      logo: "https://img/zee.png",
      embed: "https://livetgtv.lovable.app/embed/jo-165",
      watch: "",
    },
    {
      id: "jo-177",
      name: "ABP News",
      category: "News",
      language: "Hindi",
      logo: "",
      embed: "",
      watch: "",
    },
  ],
};

function renderChannels() {
  const rootRoute = createRootRoute();
  const page = createRoute({
    getParentRoute: () => rootRoute,
    path: "/channels",
    component: () => <ChannelsPage />,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([page]),
    history: createMemoryHistory({ initialEntries: ["/channels"] }),
  });
  render(<RouterProvider router={router as never} />);
}

beforeEach(() => {
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (target: string) => {
      if (String(target).includes("/api/public/channels")) {
        return new Response(JSON.stringify(CHANNELS), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("{}", { status: 200 });
    }),
  );
});

describe("the channel list", () => {
  it("asks their documented endpoint, in Hindi, with no key", () => {
    const url = channelsEndpoint({ lang: "hindi" });
    expect(url).toBe("https://livetgtv.lovable.app/api/public/channels?lang=hindi");
    expect(channelsEndpoint({ lang: "tamil", category: "Movies", q: "zee" })).toContain(
      "category=Movies",
    );
    expect(DEFAULT_TG_LANGUAGE).toBe("hindi");
  });

  it("builds the documented embed, with the app's colour", () => {
    const url = new URL(tgEmbedUrl("jo-165"));
    expect(url.origin + url.pathname).toBe("https://livetgtv.lovable.app/embed/jo-165");
    expect(url.searchParams.get("colour")).toBe("e11d2e");
    // A colour they would not accept is not sent.
    expect(new URL(tgEmbedUrl("1", { colour: "red" })).searchParams.has("colour")).toBe(false);
  });

  it("takes their JSON without trusting a single field", () => {
    const catalogue = normalizeChannels(CHANNELS);
    expect(catalogue.count).toBe(3);
    expect(catalogue.categories).toEqual(["Entertainment", "Movies", "News"]);
    // A channel with no embed address still gets one, built from its id.
    expect(catalogue.channels[2]!.embed).toContain("https://livetgtv.lovable.app/embed/jo-177");
    // Nonsense in, nothing out, and no crash.
    expect(normalizeChannels(null).channels).toEqual([]);
    expect(normalizeChannels({ channels: [{ id: "", name: "" }] }).channels).toEqual([]);
  });

  it("filters by category and by name here, without another round trip", () => {
    const catalogue = normalizeChannels(CHANNELS);
    expect(inCategory(catalogue, "Movies").map((c) => c.name)).toEqual(["Zee Cinema HD"]);
    expect(inCategory(catalogue, null)).toHaveLength(3);
    expect(matchingChannels(catalogue.channels, "zee").map((c) => c.name)).toEqual([
      "Zee Cinema HD",
    ]);
    expect(matchingChannels(catalogue.channels, "  ")).toHaveLength(3);
  });
});

describe("the Live TV page", () => {
  it("lists the channels with their logos", async () => {
    renderChannels();
    await waitFor(() => expect(screen.getAllByTestId("channel-card").length).toBe(3));
    expect(screen.getByText("Zee Cinema HD")).toBeTruthy();
    expect(screen.getByText(/TG TV player/)).toBeTruthy();
  });

  it("starts playing the first channel, and switches on one click", async () => {
    renderChannels();
    const frame = await screen.findByTestId("channel-frame");
    // Playing at once: no second step, no "select then press play".
    expect(frame.getAttribute("src")).toContain("/embed/sl-sony-hd");

    fireEvent.click(screen.getAllByTestId("channel-card")[1]!);
    await waitFor(() =>
      expect(screen.getByTestId("channel-frame").getAttribute("src")).toContain("/embed/jo-165"),
    );
  });

  it("narrows to a category, and to a name", async () => {
    renderChannels();
    await waitFor(() => expect(screen.getAllByTestId("channel-card").length).toBe(3));

    const categoryGroup = screen.getByRole("group", { name: "Category" });
    fireEvent.click(within(categoryGroup).getByRole("button", { name: "Movies" }));
    await waitFor(() => expect(screen.getAllByTestId("channel-card").length).toBe(1));

    fireEvent.click(within(categoryGroup).getByRole("button", { name: "All" }));
    fireEvent.change(screen.getByLabelText("Find a channel"), { target: { value: "abp" } });
    await waitFor(() => expect(screen.getAllByTestId("channel-card").length).toBe(1));
    expect(screen.getByText("ABP News")).toBeTruthy();
  });

  it("says so when the list will not answer, instead of showing an empty box", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("no", { status: 503 })),
    );
    renderChannels();
    await waitFor(() => expect(screen.getByText(/did not answer/)).toBeTruthy());
  });
});
