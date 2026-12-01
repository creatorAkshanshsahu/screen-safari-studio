import { useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useState } from "react";

/**
 * The search control.
 *
 * It takes a **name**, because that is the only thing a person knows. The id is an implementation
 * detail of the player: it belongs in the address bar, never in a field somebody has to fill in or
 * read back.
 */
export function NavSearch({ initial = "" }: { initial?: string }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(initial !== "");
  const [value, setValue] = useState(initial);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const query = value.trim();
    if (query.length < 2) return;
    void navigate({ to: "/search", search: { q: query } });
  };

  if (!open) {
    return (
      <button
        type="button"
        aria-label="Search films and shows"
        onClick={() => setOpen(true)}
        className="glass rounded-full p-2.5"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="glass flex items-center gap-2 rounded-full px-3 py-1.5">
      <input
        autoFocus
        aria-label="Search by name"
        placeholder="Search films and shows"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="w-40 bg-transparent text-sm outline-none placeholder:text-muted-foreground md:w-64"
      />
      <button
        type="button"
        aria-label="Close search"
        onClick={() => {
          setOpen(false);
          setValue("");
        }}
        className="text-muted-foreground"
      >
        <X className="size-4" />
      </button>
    </form>
  );
}
