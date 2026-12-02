import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

type PageHeaderProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** Extra content inside the header, under a divider (e.g. a page's agent bar). */
  children?: ReactNode;
  className?: string;
};

/**
 * Page title band used by every screen. Colours come from the `primary` tokens,
 * so re-theming globals.css re-themes every header.
 */
export function PageHeader({ title, description, actions, children, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        "relative overflow-hidden rounded-2xl border border-primary-100/80 shadow-card",
        "bg-gradient-to-br from-primary-50 via-white to-white px-5 py-5 sm:px-6",
        className,
      )}
    >
      {/* Decorative glow on the start edge (right in Arabic, left in English). */}
      <span aria-hidden className="pointer-events-none absolute -top-16 start-[-3rem] size-44 rounded-full bg-primary-200/40 blur-3xl" />
      <span aria-hidden className="pointer-events-none absolute -bottom-20 end-10 size-40 rounded-full bg-violet-200/30 blur-3xl" />

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span aria-hidden className="mt-1 h-8 w-1 shrink-0 rounded-full bg-gradient-to-b from-primary-500 to-violet-500" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children && <div className="relative mt-5 border-t border-primary-100/70 pt-5">{children}</div>}
    </header>
  );
}
