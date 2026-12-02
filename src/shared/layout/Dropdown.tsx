"use client";

import { ChevronLeft } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { EASE_OUT } from "@/shared/motion";
import { IconTile, type Tone } from "@/shared/ui";

const CloseContext = createContext<() => void>(() => {});

type DropdownProps = {
  /** Accessible name of the panel. */
  label: string;
  /** Renders the trigger; spread `props` onto the button. */
  trigger: (props: { open: boolean; onClick: () => void; "aria-expanded": boolean; "aria-controls": string }) => ReactNode;
  children: ReactNode;
  className?: string;
  testId?: string;
};

/** The one top-bar dropdown (notifications, user menu…): same panel, motion and close rules. */
export function Dropdown({ label, trigger, children, className, testId }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Close on a click outside or on Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      {trigger({ open, onClick: () => setOpen((value) => !value), "aria-expanded": open, "aria-controls": panelId })}
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label={label}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            className={cn(
              "absolute end-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] origin-top-right overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl shadow-slate-900/10 rtl:origin-top-left",
              className,
            )}
            data-testid={testId}
          >
            <CloseContext.Provider value={() => setOpen(false)}>{children}</CloseContext.Provider>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Top row of a dropdown: title (or any content) and an optional pill on the other side. */
export function DropdownHeader({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-3">
      <div className="min-w-0">{children}</div>
      {aside}
    </div>
  );
}

export function DropdownList({ children }: { children: ReactNode }) {
  return <ul className="max-h-[min(26rem,70dvh)] overflow-y-auto p-1.5">{children}</ul>;
}

export function DropdownDivider() {
  return <li role="separator" className="mx-2 my-1.5 h-px bg-slate-100" />;
}

type DropdownItemProps = {
  icon: ReactNode;
  tone?: Tone;
  title: ReactNode;
  description?: ReactNode;
  /** Link target; without it the row is a button. */
  href?: string;
  onClick?: () => void;
  /** Something on the far side instead of the chevron (a value, a badge). */
  trailing?: ReactNode;
  /** A thin red mark on the start edge for rows that need action. */
  urgent?: boolean;
  disabled?: boolean;
};

/** One row: tinted icon, title, optional description. Closes the dropdown when chosen. */
export function DropdownItem({ icon, tone = "neutral", title, description, href, onClick, trailing, urgent, disabled }: DropdownItemProps) {
  const close = useContext(CloseContext);
  const content = (
    <>
      {urgent && <span aria-hidden className="absolute inset-y-2.5 start-0 w-0.5 rounded-full bg-rose-400" />}
      <IconTile icon={icon} tone={tone} size="sm" />
      <span className="min-w-0 flex-1 text-start">
        <bdi className="block text-sm font-medium text-slate-900">{title}</bdi>
        {description && <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{description}</span>}
      </span>
      {trailing ?? (href && <ChevronLeft className="size-4 shrink-0 text-slate-300 transition-colors group-hover:text-slate-500 ltr:rotate-180" />)}
    </>
  );
  const className = cn(
    "group relative flex w-full gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-50",
    description ? "items-start" : "items-center",
  );

  return (
    <li>
      {href ? (
        <Link href={href} onClick={() => { onClick?.(); close(); }} className={className}>
          {content}
        </Link>
      ) : (
        <button type="button" disabled={disabled} onClick={() => { onClick?.(); close(); }} className={className}>
          {content}
        </button>
      )}
    </li>
  );
}
