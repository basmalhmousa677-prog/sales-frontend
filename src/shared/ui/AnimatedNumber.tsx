"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { useI18n } from "@/shared/i18n/client";
import type { ValueFormat } from "@/shared/i18n/format";
import { cn } from "@/shared/lib/cn";
import { EASE_OUT } from "@/shared/motion";

type AnimatedNumberProps = { value: number; format?: ValueFormat; duration?: number; className?: string };

/** Counts up from 0 to `value` once it scrolls into view. */
export function AnimatedNumber({ value, format = "number", duration = 1.2, className }: AnimatedNumberProps) {
  const { fmt } = useI18n();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView) return;
    const controls = animate(0, value, {
      duration: reduceMotion ? 0 : duration,
      ease: EASE_OUT,
      onUpdate: (latest) => {
        node.textContent = fmt.value(latest, format);
      },
    });
    return () => controls.stop();
  }, [inView, value, format, duration, reduceMotion, fmt]);

  return (
    <bdi ref={ref} className={cn("tabular-nums", className)}>
      {fmt.value(0, format)}
    </bdi>
  );
}
