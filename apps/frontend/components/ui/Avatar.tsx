const PALETTE = [
  "bg-accent text-accent-fg",
  "bg-info-soft text-info",
  "bg-success-soft text-success",
  "bg-warning-soft text-warning",
  "bg-danger-soft text-danger",
] as const;

function hueFromString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
  return h;
}

export function Avatar({
  name,
  email,
  size = "md",
  className = "",
}: {
  name?: string;
  email?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const source = name?.trim() || email || "?";
  const parts = source.replace(/@.*/, "").split(/[.\s_-]+/).filter(Boolean);
  const initials = (parts[0]?.[0] ?? "?").toUpperCase() + (parts[1]?.[0] ?? "").toUpperCase();
  const tone = PALETTE[hueFromString(source) % PALETTE.length];
  const dims = size === "sm" ? "size-7 text-[11px]" : size === "lg" ? "size-12 text-base" : "size-9 text-xs";
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 select-none place-items-center rounded-xl font-bold ${dims} ${tone} ${className}`}
    >
      {initials || "?"}
    </span>
  );
}
