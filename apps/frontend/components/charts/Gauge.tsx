/**
 * Jauge radiale (0 → max). Couleur par palier :
 * vert sous 60 %, ambre sous 80 %, rouge au-delà.
 */
export function Gauge({
  value,
  max = 100,
  label,
  unit = "%",
  size = 150,
  ariaLabel,
}: {
  value: number;
  max?: number;
  label: string;
  unit?: string;
  size?: number;
  ariaLabel?: string;
}) {
  const pct = Math.max(0, Math.min(1, value / (max || 1)));
  const stroke = pct < 0.6 ? "var(--success)" : pct < 0.8 ? "var(--warning)" : "var(--danger)";

  const c = size / 2;
  const r = c - 16;
  const arcLen = (Math.PI * 2 * r * 260) / 360;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg width={size} height={size * 0.72} viewBox={`0 0 ${size} ${size * 0.72}`} role="img" aria-label={ariaLabel ?? `${label} : ${value.toLocaleString("fr-FR")} ${unit}`}>
        <g transform={`rotate(140 ${c} ${c})`}>
          <circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke="var(--surface-2)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${arcLen} ${Math.PI * 2 * r}`}
          />
          <circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            stroke={stroke}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${arcLen * pct} ${Math.PI * 2 * r}`}
            style={{ transition: "stroke-dasharray 0.6s cubic-bezier(0.22,1,0.36,1)" }}
          />
        </g>
        <text x={c} y={c + 2} textAnchor="middle" fontSize={size / 6} fontWeight="700" fill="var(--fg)" className="font-mono tabular-nums">
          {Math.round(value).toLocaleString("fr-FR")}
        </text>
        <text x={c} y={c + 2 + size / 8} textAnchor="middle" fontSize="11" fill="var(--muted)">
          {unit}
        </text>
      </svg>
      <p className="text-xs font-medium text-muted">{label}</p>
    </div>
  );
}
