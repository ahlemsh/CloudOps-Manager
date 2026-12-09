"use client";

import { useId, type CSSProperties } from "react";

/**
 * Mini courbe sans axes. `stroke` est une variable CSS
 * (--chart-1, --accent, ...) pour suivre le thème.
 */
export function Sparkline({
  data,
  stroke = "var(--chart-1)",
  fill = true,
  className = "",
  style,
}: {
  data: number[];
  stroke?: string;
  fill?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (data.length < 2) {
    return <div className={`h-full w-full rounded bg-surface-2 ${className}`} aria-hidden="true" />;
  }

  const W = 100;
  const H = 32;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => [
    (i / (data.length - 1)) * W,
    H - 4 - ((v - min) / range) * (H - 8),
  ] as const);

  const line = pts.map(([x, y], i) => (i === 0 ? `M${x},${y}` : `L${x},${y}`)).join(" ");
  const area = `${line} L${W},${H} L0,${H} Z`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={`h-full w-full ${className}`}
      aria-hidden="true"
      style={style}
    >
      {fill && (
        <>
          <defs>
            <linearGradient id={`spark-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity="0.3" />
              <stop offset="100%" stopColor={stroke} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#spark-${gid})`} />
        </>
      )}
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
