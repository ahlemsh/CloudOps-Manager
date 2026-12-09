"use client";

import type { ReactNode } from "react";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { useCountUp } from "@/lib/hooks";
import { Card } from "./Card";

export type Trend = { value: number; label?: string } | null;

const TREND_STYLES = {
  up: { icon: TrendingUp, cls: "text-success bg-success-soft" },
  down: { icon: TrendingDown, cls: "text-danger bg-danger-soft" },
  flat: { icon: Minus, cls: "text-muted bg-surface-2" },
} as const;

export function KpiCard({
  label,
  value,
  suffix = "",
  trend = null,
  sparkline = null,
  sparklineLabel = "",
  index = 0,
}: {
  label: string;
  value: number;
  suffix?: string;
  trend?: Trend;
  sparkline?: ReactNode;
  sparklineLabel?: string;
  index?: number;
}) {
  const animated = useCountUp(value);
  const direction = !trend ? "flat" : trend.value > 0 ? "up" : trend.value < 0 ? "down" : "flat";
  const { icon: TrendIcon, cls } = TREND_STYLES[direction];

  return (
    <Card hover className="p-5">
      <div className="fade-up" style={{ animationDelay: `${index * 60}ms` }}>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
        <div className="mt-2 flex items-end justify-between gap-3">
          <p className="font-mono text-3xl font-bold tabular-nums text-fg">
            {Number.isInteger(value) ? Math.round(animated) : animated.toFixed(1)}
            <span className="ml-1 text-base font-medium text-muted">{suffix}</span>
          </p>
          {sparkline && (
            <div className="h-10 w-24 shrink-0" aria-hidden="true">
              {sparkline}
            </div>
          )}
        </div>
        {trend && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs">
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${cls}`}>
              <TrendIcon size={12} aria-hidden="true" />
              {trend.value > 0 ? "+" : ""}
              {trend.value}%
            </span>
            {trend.label && <span className="text-muted">{trend.label}</span>}
          </p>
        )}
        {sparkline && sparklineLabel && <span className="sr-only">{sparklineLabel}</span>}
      </div>
    </Card>
  );
}
