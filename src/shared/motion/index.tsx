"use client";

import { motion, type Variants } from "motion/react";
import type { ReactNode } from "react";

/** Shared easing curve so every animation in the ERP feels the same. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

type BaseProps = { children: ReactNode; className?: string };

export function FadeIn({ children, className, delay = 0, y = 12 }: BaseProps & { delay?: number; y?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}

const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

/** Animates its `StaggerItem` children one after another. */
export function Stagger({ children, className, delay = 0, step = 0.07 }: BaseProps & { delay?: number; step?: number }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: step, delayChildren: delay } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: BaseProps) {
  return (
    <motion.div className={className} variants={staggerItem}>
      {children}
    </motion.div>
  );
}
