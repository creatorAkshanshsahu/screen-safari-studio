import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SerialLookup() {
  const navigate = useNavigate();
  const [kind, setKind] = useState("anime");
  const [title, setTitle] = useState("");
  const [episode, setEpisode] = useState(1);
  return (
    <section className="catalogue-section px-4 py-6 md:px-12">
      <h2 className="mb-4 text-lg font-semibold md:text-2xl">Anime &amp; drama</h2>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(title)) void navigate({ to: "/watch/$id", params: { id: `${kind}:${title}` }, search: { episode, season: 1 } }); }}>
        <label className="flex flex-col gap-2 text-xs text-muted-foreground">Category<select aria-label="Serial category" value={kind} onChange={(event) => setKind(event.target.value)} className="glass h-11 rounded-md px-3 text-foreground"><option value="anime">Anime</option><option value="drama">Drama</option></select></label>
        <label className="flex min-w-40 flex-1 flex-col gap-2 text-xs text-muted-foreground">Title slug<input aria-label="Title slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={title} onChange={(event) => setTitle(event.target.value.toLowerCase())} className="glass h-11 rounded-md px-3 text-foreground" /></label>
        <label className="flex flex-col gap-2 text-xs text-muted-foreground">Episode<input aria-label="Serial episode" type="number" min={1} required value={episode} onChange={(event) => setEpisode(Math.max(1, Math.floor(Number(event.target.value))))} className="glass h-11 w-20 rounded-md px-3 text-foreground" /></label>
        <Button type="submit" className="h-11"><Play />Play episode</Button>
      </form>
    </section>
  );
}