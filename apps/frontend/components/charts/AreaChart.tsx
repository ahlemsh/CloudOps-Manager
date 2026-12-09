"use client";

import { useMemo, useState, useId } from "react";

export type AreaSeries = {
  label: string;
  color: string; // ex. "var(--chart-1)"
  points: { x: number; y: number }[]; // x = timestamp ms, y = valeur
};

const M = { top: 12, right: 14, bottom: 26, left: 44 };
const W = 640;
const H = 240;

function fmtX(ts: number, span: number): string {
  const d = new Date(ts);
  if (span > 20 * 3600_000) return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function fmtY(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `${(v / 1_000_000).toFixed(1)} M`;
  if (Math.abs(v) >= 1000) return `${(v / 1000).toFixed(1)} k`;
  return v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}

/**
 * Graphique en aires/lignes avec axes et infobulle au survol.
 * Les séries utilisent les tokens chart-* pour suivre le thème.
 */
export function AreaChart({
  series,
  unit = "",
  ariaLabel,
  yMax,
}: {
  series: AreaSeries[];
  unit?: string;
  ariaLabel: string;
  yMax?: number;
}) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [hover, setHover] = useState<number | null>(null);

  const allPoints = series.flatMap((s) => s.points);
  const { minX, maxX, minY, maxY } = useMemo(() => {
    const xs = allPoints.map((p) => p.x);
    const ys = allPoints.map((p) => p.y);
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(0, ...ys),
      maxY: yMax ?? Math.max(...ys, 1),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, yMax]);

  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const px = (x: number) => M.left + ((x - minX) / spanX) * (W - M.left - M.right);
  const py = (y: number) => M.top + (1 - (y - minY) / spanY) * (H - M.top - M.bottom);

  if (allPoints.length < 2) {
    return (
      <div className="grid h-56 place-items-center text-sm text-muted" role="img" aria-label={ariaLabel}>
        Données insuffisantes pour tracer le graphique
      </div>
    );
  }

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minY + t * spanY);
  const xTickCount = 5;
  const xTicks = Array.from({ length: xTickCount }, (_, i) => minX + ((i + 0.5) / xTickCount) * spanX);

  // Points les plus proches du survol pour l'infobulle
  const hoverData = hover !== null
    ? series.map((s) => {
        const nearest = s.points.reduce((best, p) =>
          Math.abs(px(p.x) - hover) < Math.abs(px(best.x) - hover) ? p : best
        );
        return { label: s.label, color: s.color, value: nearest.y, x: nearest.x };
      })
    : null;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label={ariaLabel}
      onMouseLeave={() => setHover(null)}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const svgX = ((e.clientX - rect.left) / rect.width) * W;
        setHover(Math.max(M.left, Math.min(W - M.right, svgX)));
      }}
    >
      <defs>
        {series.map((s, i) => (
          <linearGradient key={s.label} id={`area-${gid}-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={s.color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={s.color} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>

      {/* grille horizontale + axe Y */}
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={M.left} x2={W - M.right} y1={py(t)} y2={py(t)} stroke="var(--line)" strokeWidth="1" strokeDasharray="3 4" />
          <text x={M.left - 8} y={py(t) + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)" className="font-mono tabular-nums">
            {fmtY(t)}
          </text>
        </g>
      ))}

      {/* axe X */}
      {xTicks.map((t) => (
        <text key={t} x={px(t)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--muted)">
          {fmtX(t, spanX)}
        </text>
      ))}

      {/* aires et lignes */}
      {series.map((s, i) => {
        const line = s.points.map((p, j) => `${j === 0 ? "M" : "L"}${px(p.x)},${py(p.y)}`).join(" ");
        const area = `${line} L${px(s.points[s.points.length - 1].x)},${py(minY)} L${px(s.points[0].x)},${py(minY)} Z`;
        return (
          <g key={s.label}>
            <path d={area} fill={`url(#area-${gid}-${i})`} />
            <path d={line} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })}

      {/* réticule de survol */}
      {hover !== null && hoverData && (
        <g>
          <line x1={hover} x2={hover} y1={M.top} y2={H - M.bottom} stroke="var(--muted)" strokeWidth="1" strokeDasharray="2 3" />
          {hoverData.map((d) => (
            <circle key={d.label} cx={px(d.x)} cy={py(d.value)} r="3.5" fill="var(--surface)" stroke={d.color} strokeWidth="2" />
          ))}
        </g>
      )}

      {/* infobulle */}
      {hover !== null && hoverData && (
        <g>
          <rect
            x={Math.min(Math.max(hover - 80, 4), W - 168)}
            y={M.top + 2}
            width="164"
            height={20 + hoverData.length * 14}
            rx="8"
            fill="var(--surface)"
            stroke="var(--line)"
          />
          <text x={Math.min(Math.max(hover - 80, 4), W - 168) + 8} y={M.top + 16} fontSize="10" fill="var(--muted)">
            {fmtX(hoverData[0].x, spanX)}
          </text>
          {hoverData.map((d, i) => (
            <text
              key={d.label}
              x={Math.min(Math.max(hover - 80, 4), W - 168) + 8}
              y={M.top + 30 + i * 14}
              fontSize="10.5"
              fill="var(--fg)"
              className="font-mono tabular-nums"
            >
              {d.label}: {fmtY(d.value)}{unit}
            </text>
          ))}
        </g>
      )}
    </svg>
  );
}
