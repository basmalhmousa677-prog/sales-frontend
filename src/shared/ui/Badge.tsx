import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { toneStyles, type Tone } from "./tones";

type BadgeProps = { tone?: Tone; dot?: boolean; children: ReactNode; className?: string };

export function Badge({ tone = "neutral", dot = false, children, className }: BadgeProps) {
  const styles = toneStyles[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        styles.soft,
        styles.text,
        styles.ring,
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full", styles.dot)} />}
      {children}
    </span>
  );
}
