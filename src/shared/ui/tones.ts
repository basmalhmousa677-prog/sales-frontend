/**
 * Semantic colour tones. Components take a `tone` instead of raw colours,
 * so statuses look the same in every module.
 */
export type Tone = "neutral" | "primary" | "info" | "success" | "warning" | "danger" | "violet";

export const toneStyles: Record<Tone, { soft: string; text: string; solid: string; dot: string; ring: string }> = {
  neutral: { soft: "bg-slate-100", text: "text-slate-700", solid: "bg-slate-500", dot: "bg-slate-400", ring: "ring-slate-200" },
  primary: { soft: "bg-primary-50", text: "text-primary-700", solid: "bg-primary-600", dot: "bg-primary-500", ring: "ring-primary-100" },
  info: { soft: "bg-sky-50", text: "text-sky-700", solid: "bg-sky-500", dot: "bg-sky-500", ring: "ring-sky-100" },
  success: { soft: "bg-emerald-50", text: "text-emerald-700", solid: "bg-emerald-500", dot: "bg-emerald-500", ring: "ring-emerald-100" },
  warning: { soft: "bg-amber-50", text: "text-amber-700", solid: "bg-amber-500", dot: "bg-amber-500", ring: "ring-amber-100" },
  danger: { soft: "bg-rose-50", text: "text-rose-700", solid: "bg-rose-500", dot: "bg-rose-500", ring: "ring-rose-100" },
  violet: { soft: "bg-violet-50", text: "text-violet-700", solid: "bg-violet-500", dot: "bg-violet-500", ring: "ring-violet-100" },
};

/** Hex values for libraries that need real colours (charts). Keep in sync with globals.css. */
export const chartColors = {
  primary: "#4f46e5",
  primarySoft: "#a5b4fc",
  muted: "#94a3b8",
  grid: "#e2e8f0",
  axis: "#64748b",
  forecast: "#f59e0b",
  band: "rgba(245, 158, 11, 0.15)",
} as const;
