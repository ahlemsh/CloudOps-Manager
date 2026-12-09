import type { ReactNode } from "react";

type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "accent";

const TONES: Record<Tone, string> = {
  neutral: "bg-surface-2 text-muted border border-line",
  info: "bg-info-soft text-info border border-info/25",
  success: "bg-success-soft text-success border border-success/25",
  warning: "bg-warning-soft text-warning border border-warning/25",
  danger: "bg-danger-soft text-danger border border-danger/25",
  accent: "bg-accent-soft text-accent-strong border border-accent/30",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * Pilule de statut : point coloré + libellé.
 * `style` vient des maps partagées de lib/status-maps.ts
 * (ex. SERVER_STATUS, ALERT_SEVERITY...).
 */
export function StatusPill({
  style,
  showDot = true,
  className = "",
}: {
  style: { label: string; pill: string; dot: string };
  showDot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.pill} ${className}`}
    >
      {showDot && <span className={`size-1.5 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />}
      {style.label}
    </span>
  );
}
