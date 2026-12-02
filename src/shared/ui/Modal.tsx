"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, type ReactNode } from "react";
import { useI18n } from "@/shared/i18n/client";
import { cn } from "@/shared/lib/cn";
import { EASE_OUT } from "@/shared/motion";
import { Button } from "./Button";
import { IconTile } from "./IconTile";
import type { Tone } from "./tones";

export type ModalSize = "sm" | "md" | "lg";

const SIZES: Record<ModalSize, string> = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl" };

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** Icon element shown in a tinted tile beside the title. */
  icon?: ReactNode;
  tone?: Tone;
  size?: ModalSize;
  children: ReactNode;
  /** Actions pinned to the bottom (cancel + primary). With a form in the body, give the
   *  submit button `form="<form id>"` so it stays outside the scrolling area. */
  footer?: ReactNode;
  className?: string;
};

/**
 * The one dialog for every module: fixed header, scrolling body, fixed footer.
 * A bottom sheet on phones, centred from `sm` up.
 */
export function Modal({ open, onClose, title, description, icon, tone = "primary", size = "md", children, footer, className }: ModalProps) {
  const { common } = useI18n();
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    // Keep the page behind from scrolling while the dialog is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            className={cn(
              "relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-slate-900/5 sm:max-h-[min(88dvh,760px)] sm:rounded-3xl",
              SIZES[size],
              className,
            )}
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 16 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            <header className="flex shrink-0 items-start gap-3.5 px-6 pb-4 pt-6">
              {icon && <IconTile icon={icon} tone={tone} />}
              <div className="min-w-0 flex-1 pt-0.5">
                <h2 id={titleId} className="text-lg font-semibold leading-snug text-slate-900">{title}</h2>
                {description && <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-slate-500">{description}</p>}
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label={common.close} className="-me-2 -mt-1 shrink-0 rounded-full">
                <X />
              </Button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-slate-100 px-6 py-5 [scrollbar-color:var(--color-slate-300)_transparent] [scrollbar-width:thin]">
              {children}
            </div>

            {footer && (
              <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:items-center sm:justify-end [&>*]:w-full sm:[&>*]:w-auto">
                {footer}
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** A titled group of fields inside a modal form. */
export function FormSection({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cn("space-y-4", className)}>
      {title && (
        <legend className="mb-3 flex w-full items-center gap-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {title}
          <span className="h-px flex-1 bg-slate-100" />
        </legend>
      )}
      {children}
    </fieldset>
  );
}
