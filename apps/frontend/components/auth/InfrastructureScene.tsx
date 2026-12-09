/**
 * Illustration d'infrastructure : nuages, baies de serveurs, nœuds connectés.
 * Couleurs basées sur les tokens (accent, info) — suit le thème.
 */
export function InfrastructureScene() {
  return (
    <svg
      viewBox="0 0 480 360"
      className="h-full w-full"
      role="img"
      aria-label="Illustration d'une infrastructure cloud supervisée : nuages, serveurs et nœuds connectés"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="scene-glow" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stopColor="var(--info)" stopOpacity="0.25" />
          <stop offset="100%" stopColor="var(--info)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="scene-rack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--surface-2)" />
          <stop offset="100%" stopColor="var(--surface)" />
        </linearGradient>
      </defs>

      <rect width="480" height="360" fill="url(#scene-glow)" />

      {/* Grille en perspective */}
      <g opacity="0.35" transform="translate(0, 208)">
        {Array.from({ length: 9 }).map((_, i) => (
          <line
            key={`v${i}`}
            x1={80 + i * 40}
            y1="0"
            x2={-60 + i * 70}
            y2="140"
            stroke="var(--info)"
            strokeWidth="0.7"
            opacity="0.5"
          />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <line
            key={`h${i}`}
            x1="0"
            y1={i * i * 14 + 6}
            x2="480"
            y2={i * i * 14 + 6}
            stroke="var(--info)"
            strokeWidth="0.7"
            opacity="0.4"
          />
        ))}
      </g>

      {/* Nœud central (nuage) */}
      <g transform="translate(240, 108)">
        <circle r="58" fill="var(--surface-2)" opacity="0.55" />
        <circle r="58" fill="none" stroke="var(--accent)" strokeWidth="1.2" opacity="0.65" />
        <circle r="70" fill="none" stroke="var(--accent)" strokeWidth="0.6" strokeDasharray="2 8" opacity="0.4" />
        <path
          d="M-22 8 a14 14 0 0 1 4-27 a18 18 0 0 1 34-7 a13 13 0 0 1 12 22 a10 10 0 0 1-3 12 z"
          fill="var(--surface)"
          stroke="var(--accent)"
          strokeWidth="1.6"
        />
        <circle cx="-2" cy="-6" r="4.5" fill="var(--accent)" opacity="0.9" />
      </g>

      {/* Baies de serveurs */}
      {[
        { x: 96, y: 200 },
        { x: 316, y: 200 },
      ].map((rack) => (
        <g key={`rack-${rack.x}`} transform={`translate(${rack.x}, ${rack.y})`}>
          <rect width="68" height="92" rx="8" fill="url(#scene-rack)" stroke="var(--line)" strokeWidth="1" />
          {[0, 1, 2].map((u) => (
            <g key={u} transform={`translate(10, ${14 + u * 24})`}>
              <rect width="48" height="16" rx="4" fill="var(--surface-2)" stroke="var(--line)" strokeWidth="0.8" />
              <circle cx="9" cy="8" r="2.4" fill={u === 0 ? "var(--success)" : "var(--info)"} className={u === 0 ? "pulse-dot" : undefined} />
              <line x1="18" y1="8" x2="38" y2="8" stroke="var(--muted)" strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
            </g>
          ))}
        </g>
      ))}

      {/* Nœuds latéraux */}
      {[
        { x: 56, y: 92, label: "db" },
        { x: 398, y: 76, label: "api" },
      ].map((n) => (
        <g key={n.label} transform={`translate(${n.x}, ${n.y})`}>
          <rect x="-22" y="-16" width="44" height="32" rx="8" fill="var(--surface-2)" stroke="var(--info)" strokeWidth="1" />
          <circle cx="-9" cy="0" r="3" fill="var(--accent)" />
          <rect x="-1" y="-4" width="18" height="8" rx="3" fill="var(--info)" opacity="0.45" />
        </g>
      ))}

      {/* Liens animés */}
      <g stroke="var(--info)" strokeWidth="1.2" fill="none" opacity="0.7">
        <path className="link-flow" d="M78 108 C 130 140, 150 150, 188 132" />
        <path className="link-flow" d="M376 92 C 330 130, 320 150, 292 136" />
        <path className="link-flow" d="M130 220 C 160 190, 180 175, 208 160" />
        <path className="link-flow" d="M316 224 C 290 196, 275 180, 268 166" />
      </g>

      {/* Nœuds relais */}
      {[
        [188, 132],
        [292, 136],
        [208, 160],
        [268, 166],
      ].map(([x, y]) => (
        <circle key={`relay-${x}-${y}`} cx={x} cy={y} r="3" fill="var(--accent)" opacity="0.85" />
      ))}
    </svg>
  );
}
