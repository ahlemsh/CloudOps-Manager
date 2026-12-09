"use client";

import { useState, type ReactNode } from "react";
import { useEscapeKey } from "@/lib/hooks";

/**
 * Tooltip accessible : déclenché au focus et au survol,
 * fermeture à l'Échap et à la sortie.
 */
export function Tooltip({
  label,
  children,
  side = "top",
}: {
  label: string;
  children: ReactNode;
  side?: "top" | "bottom" | "right";
}) {
  const [open, setOpen] = useState(false);
  useEscapeKey(open, () => setOpen(false));

  const position =
    side === "bottom"
      ? "top-full left-1/2 mt-2 -translate-x-1/2"
      : side === "right"
        ? "left-full top-1/2 ml-2 -translate-y-1/2"
        : "bottom-full left-1/2 mb-2 -translate-x-1/2";

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <span
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-describedby={open ? "tooltip" : undefined}
        className="inline-flex"
      >
        {children}
      </span>
      {open && (
        <span
          role="tooltip"
          id="tooltip"
          className={`pointer-events-none absolute z-50 ${position} whitespace-nowrap rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-fg shadow-pop`}
        >
          {label}
        </span>
      )}
    </span>
  );
}
