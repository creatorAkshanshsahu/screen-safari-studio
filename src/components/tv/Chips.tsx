/** A row of choices — a genre, a language, a kind. One of them is always current. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
  label: string;
}) {
  return (
    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-2 md:px-12" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value || "all"}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition md:text-sm ${
            value === option.value ? "bg-primary text-primary-foreground" : "glass text-muted-foreground hover:text-foreground"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
