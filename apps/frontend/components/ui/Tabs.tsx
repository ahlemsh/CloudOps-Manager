"use client";

export type TabItem = { id: string; label: string; badge?: string | number };

export function Tabs({
  items,
  active,
  onChange,
  className = "",
  ariaLabel = "Onglets",
}: {
  items: TabItem[];
  active: string;
  onChange: (id: string) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 rounded-xl border border-line bg-surface-2 p-1 ${className}`}
    >
      {items.map((item) => {
        const selected = item.id === active;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
              selected
                ? "bg-surface text-fg shadow-soft"
                : "text-muted hover:text-fg"
            }`}
          >
            {item.label}
            {item.badge !== undefined && (
              <span
                className={`rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums ${
                  selected ? "bg-accent-soft text-accent-strong" : "bg-surface text-muted"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
