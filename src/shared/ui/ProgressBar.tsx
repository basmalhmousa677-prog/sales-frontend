"use client";

import { motion } from "motion/react";
import { cn } from "@/shared/lib/cn";
import { EASE_OUT } from "@/shared/motion";
import { toneStyles, type Tone } from "./tones";

type ProgressBarProps = { value: number; tone?: Tone; className?: string; delay?: number; label?: string };

/** `value` is 0–100. Fills from the start edge (right in RTL). */
export function ProgressBar({ value, tone = "primary", className, delay = 0, label }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-slate-100", className)}
    >
      <motion.div
        className={cn("h-full rounded-full", toneStyles[tone].solid)}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.9, delay, ease: EASE_OUT }}
      />
    </div>
  );
}
