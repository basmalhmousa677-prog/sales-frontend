import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { toneStyles, type Tone } from "./tones";

/** A tinted square holding an icon. Pass the icon as an element: `icon={<Users />}`. */
export function IconTile({ icon, tone = "primary", size = "md", className }: { icon: ReactNode; tone?: Tone; size?: "sm" | "md"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center",
        size === "md" ? "size-11 rounded-xl [&_svg]:size-5" : "size-8 rounded-lg [&_svg]:size-4",
        toneStyles[tone].soft,
        toneStyles[tone].text,
        className,
      )}
    >
      {icon}
    </span>
  );
}
