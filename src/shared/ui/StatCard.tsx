"use client";

import { TrendingDown, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import type { ValueFormat } from "@/shared/i18n/format";
import { cn } from "@/shared/lib/cn";
import { AnimatedNumber } from "./AnimatedNumber";
import { Card } from "./Card";
import { IconTile } from "./IconTile";
import type { Tone } from "./tones";

export type StatCardProps = {
  label: string;
  value: number;
  format?: ValueFormat;
  icon: ReactNode;
  tone?: Tone;
  /** Change vs previous period, in percent. */
  delta?: number;
  deltaLabel?: string;
  /** Small text under the value when there is no delta. */
  hint?: ReactNode;
};

export function StatCard({ label, value, format, icon, tone = "primary", delta, deltaLabel, hint }: StatCardProps) {
  const positive = (delta ?? 0) >= 0;
  return (
    <Card className="group relative h-full overflow-hidden p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            <AnimatedNumber value={value} format={format} />
          </p>
        </div>
        <IconTile icon={icon} tone={tone} className="transition-transform duration-300 group-hover:scale-110" />
      </div>

      {delta !== undefined ? (
        <div className="mt-4 flex items-center gap-2 text-xs">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
              positive ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700",
            )}
          >
            {positive ? <TrendingUp className="size-3.5" /> : <TrendingDown className="size-3.5" />}
            <span dir="ltr">{`${positive ? "+" : ""}${delta.toFixed(1)}%`}</span>
          </span>
          {deltaLabel && <span className="text-slate-400">{deltaLabel}</span>}
        </div>
      ) : (
        hint && <p className="mt-4 text-xs text-slate-500">{hint}</p>
      )}
    </Card>
  );
}
