"use client";

import { Target } from "lucide-react";
import { motion } from "motion/react";
import { EASE_OUT } from "@/shared/motion";
import { AnimatedNumber, Card, CardContent, CardHeader, IconTile, chartColors } from "@/shared/ui";
import { useSalesI18n } from "../../i18n/client";

type TargetProgressProps = { achieved: number; goal: number; daysLeft: number };

const SIZE = 172;
const STROKE = 13;
const RADIUS = (SIZE - STROKE) / 2;

export function TargetProgress({ achieved, goal, daysLeft }: TargetProgressProps) {
  const { t, fmt } = useSalesI18n();
  const ratio = goal > 0 ? Math.min(achieved / goal, 1) : 0;
  const d = t.dashboard;

  return (
    <Card className="h-full">
      <CardHeader title={d.monthlyTarget} description={d.daysLeft(daysLeft)} action={<IconTile icon={<Target />} tone="success" size="sm" />} />
      <CardContent className="flex flex-col items-center gap-6">
        <div className="relative" style={{ width: SIZE, height: SIZE }}>
          <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90">
            <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke={chartColors.grid} strokeWidth={STROKE} />
            <motion.circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={chartColors.primary}
              strokeWidth={STROKE}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: ratio }}
              transition={{ duration: 1.4, delay: 0.3, ease: EASE_OUT }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AnimatedNumber value={ratio * 100} format="percent" className="text-3xl font-bold text-slate-900" />
            <span className="text-xs text-slate-500">{d.ofTarget}</span>
          </div>
        </div>
        <dl className="grid w-full grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">{d.achieved}</dt>
            <dd className="mt-1 font-semibold tabular-nums text-slate-900"><bdi>{fmt.money(achieved)}</bdi></dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">{d.remaining}</dt>
            <dd className="mt-1 font-semibold tabular-nums text-slate-900"><bdi>{fmt.money(Math.max(goal - achieved, 0))}</bdi></dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
