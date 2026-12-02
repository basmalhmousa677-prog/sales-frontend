"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export type SegmentOption<T extends string> = { value: T; label: string; count?: number; icon?: ReactNode };

type SegmentedControlProps<T extends string> = {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** One swipeable row with arrows instead of wrapping onto new lines. */
  scrollable?: boolean;
  /** Show only each option's icon; the label stays as its accessible name and tooltip. */
  iconOnly?: boolean;
  className?: string;
};

/** Filter tabs with a sliding highlight. */
export function SegmentedControl<T extends string>({ options, value, onChange, scrollable, iconOnly, className }: SegmentedControlProps<T>) {
  const layoutId = useId();
  const tabs = options.map((option) => {
    const active = option.value === value;
    return (
      <button
        key={option.value}
        type="button"
        role="tab"
        aria-selected={active}
        data-active={active || undefined}
        aria-label={iconOnly ? option.label : undefined}
        title={iconOnly ? option.label : undefined}
        onClick={() => onChange(option.value)}
        className={cn(
          "relative rounded-lg py-1.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary-300",
          iconOnly ? "px-2.5" : "px-3",
          scrollable && "shrink-0 snap-start whitespace-nowrap",
          active ? "text-slate-900" : "text-slate-500 hover:text-slate-700",
        )}
      >
        {active && (
          <motion.span layoutId={layoutId} className="absolute inset-0 rounded-lg bg-white shadow-sm" transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} />
        )}
        <span className="relative flex items-center gap-1.5 [&_svg]:size-4">
          {option.icon}
          {!iconOnly && option.label}
          {option.count !== undefined && <span className="rounded-full bg-slate-200/70 px-1.5 text-xs tabular-nums text-slate-600">{option.count}</span>}
        </span>
      </button>
    );
  });

  if (scrollable) return <ScrollStrip value={value} className={className}>{tabs}</ScrollStrip>;
  return (
    <div role="tablist" className={cn("inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1", className)}>
      {tabs}
    </div>
  );
}

/** Horizontal swiper: touch/trackpad swipe, plus arrow buttons that show only when there is more to see. */
function ScrollStrip({ value, className, children }: { value: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // In RTL, scrollLeft runs from 0 down to negative values, so compare magnitudes.
    const offset = Math.abs(el.scrollLeft);
    setEdges({ start: offset > 1, end: offset + el.clientWidth < el.scrollWidth - 1 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure]);

  // Keep the chosen tab in view (scrolling only the strip, never the page).
  useEffect(() => {
    const el = ref.current;
    const tab = el?.querySelector<HTMLElement>("[data-active]");
    if (!el || !tab) return;
    const box = el.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    if (rect.left < box.left) el.scrollBy({ left: rect.left - box.left - 8, behavior: "smooth" });
    else if (rect.right > box.right) el.scrollBy({ left: rect.right - box.right + 8, behavior: "smooth" });
  }, [value]);

  const scroll = (toward: "start" | "end") => {
    const el = ref.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const step = el.clientWidth * 0.7;
    el.scrollBy({ left: (toward === "end") === rtl ? -step : step, behavior: "smooth" });
  };

  return (
    <div className={cn("relative flex min-w-0 items-center rounded-xl bg-slate-100 p-1", className)}>
      <StripArrow side="start" visible={edges.start} onClick={() => scroll("start")} />
      <div
        ref={ref}
        role="tablist"
        className="flex min-w-0 flex-1 snap-x snap-mandatory gap-1 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <StripArrow side="end" visible={edges.end} onClick={() => scroll("end")} />
    </div>
  );
}

function StripArrow({ side, visible, onClick }: { side: "start" | "end"; visible: boolean; onClick: () => void }) {
  if (!visible) return null;
  // ChevronRight points to the start in RTL and to the end in LTR; flip as needed.
  const Icon = side === "start" ? ChevronRight : ChevronLeft;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={onClick}
      className="z-10 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition-colors hover:text-slate-900"
    >
      <Icon className="size-4 ltr:rotate-180" />
    </button>
  );
}
