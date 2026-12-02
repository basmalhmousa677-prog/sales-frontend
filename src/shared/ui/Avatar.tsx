import { cn } from "@/shared/lib/cn";
import { getInitials } from "@/shared/lib/text";

const palette = [
  "bg-primary-100 text-primary-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
];

/** Same name → same colour, so a person is recognisable across screens. */
function colorFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return palette[hash % palette.length];
}

export function Avatar({ name, size = "md", className }: { name: string; size?: "sm" | "md"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        size === "md" ? "size-9 text-sm" : "size-7 text-xs",
        colorFor(name),
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
