import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

/**
 * Glassmorphism surface: translucent white + backdrop blur.
 * Looks best on top of <GlassBackdrop /> (soft colour blobs behind the content).
 */
export const glassStyles =
  "rounded-2xl border border-white/70 bg-white/55 shadow-[0_8px_32px_-12px_rgba(30,27,75,0.18)] ring-1 ring-slate-900/[0.04] backdrop-blur-xl";

export function GlassCard({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn(glassStyles, className)} {...props} />;
}

type GlassTileProps = {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  /** Small line under the value, e.g. a total amount. */
  hint?: ReactNode;
  /** Tailwind gradient stops, e.g. "from-rose-500 to-pink-500". */
  accent: string;
  active?: boolean;
  onClick?: () => void;
};

/** Summary tile that doubles as a filter toggle (used on list pages). */
export function GlassTile({ icon, label, value, hint, accent, active, onClick }: GlassTileProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border p-4 text-start backdrop-blur-xl transition-all duration-300",
        "shadow-[0_8px_32px_-12px_rgba(30,27,75,0.18)] hover:-translate-y-0.5",
        active ? "border-white bg-white/85 ring-2 ring-primary-300" : "border-white/70 bg-white/55 hover:bg-white/70",
      )}
    >
      <span className={cn("absolute inset-y-0 start-0 w-1 bg-gradient-to-b", accent)} />
      <span className={cn("inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg [&_svg]:size-5", accent)}>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-slate-500">{label}</span>
        <span className="block text-2xl font-bold tabular-nums text-slate-900">{value}</span>
        {hint && <span className="block truncate text-xs text-slate-500">{hint}</span>}
      </span>
    </button>
  );
}

/** Decorative colour blobs placed behind a page so glass surfaces have something to blur. */
export function GlassBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      <div className="absolute -top-24 start-[10%] size-[26rem] rounded-full bg-primary-300/50 blur-3xl" />
      <div className="absolute top-1/3 end-[-6rem] size-[22rem] rounded-full bg-violet-300/45 blur-3xl" />
      <div className="absolute bottom-[-6rem] start-1/3 size-[24rem] rounded-full bg-sky-300/45 blur-3xl" />
    </div>
  );
}
