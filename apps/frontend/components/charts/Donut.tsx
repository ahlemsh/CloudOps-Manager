export type DonutSlice = {
  label: string;
  value: number;
  color: string; // ex. "var(--chart-1)"
};

/**
 * Anneau de répartition avec légende accessible.
 * Le mode sombre suit automatiquement grâce aux tokens CSS.
 */
export function Donut({
  slices,
  size = 180,
  thickness = 22,
  centerLabel,
  centerValue,
  ariaLabel,
}: {
  slices: DonutSlice[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  ariaLabel: string;
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const r = (size - thickness) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;

  // Fractions cumulées calculées sans mutation (compatible React Compiler).
  const arcs = slices.map((s, i) => {
    const frac = total > 0 ? s.value / total : 0;
    const before = slices
      .slice(0, i)
      .reduce((sum, x) => sum + (total > 0 ? x.value / total : 0), 0);
    return { ...s, dash: frac * circ, offset: before * circ };
  });

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={ariaLabel}>
        <circle cx={c} cy={c} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={thickness} />
        {arcs.map((a) => (
          <circle
            key={a.label}
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth={thickness}
            strokeDasharray={`${a.dash} ${circ - a.dash}`}
            strokeDashoffset={-a.offset}
            transform={`rotate(-90 ${c} ${c})`}
            strokeLinecap="butt"
          />
        ))}
        {(centerValue || centerLabel) && (
          <>
            {centerValue && (
              <text
                x={c}
                y={c + 1}
                textAnchor="middle"
                fontSize={size / 8}
                fontWeight="700"
                fill="var(--fg)"
                className="font-mono tabular-nums"
              >
                {centerValue}
              </text>
            )}
            {centerLabel && (
              <text x={c} y={c + size / 8.5} textAnchor="middle" fontSize="10.5" fill="var(--muted)">
                {centerLabel}
              </text>
            )}
          </>
        )}
      </svg>
      <ul className="flex min-w-36 flex-col gap-2 text-sm">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-muted">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden="true" />
              {s.label}
            </span>
            <span className="font-mono font-semibold tabular-nums text-fg">
              {s.value.toLocaleString("fr-FR")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
