"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, type ReactNode } from "react";
import { useI18n } from "@/shared/i18n/client";
import { cn } from "@/shared/lib/cn";
import { EASE_OUT } from "@/shared/motion";
import { Button } from "./Button";

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

/** Side panel that slides in from the end edge (left in Arabic, right in English). */
export function Drawer({ open, onClose, title, description, children, footer, className }: DrawerProps) {
  const { dir, common } = useI18n();
  const titleId = useId();
  const offscreen = dir === "rtl" ? "-100%" : "100%";

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-[2px]"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={cn("absolute inset-y-0 end-0 flex w-full max-w-lg flex-col bg-white shadow-2xl", className)}
            initial={{ x: offscreen }}
            animate={{ x: 0 }}
            exit={{ x: offscreen }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
              <div className="min-w-0">
                <h2 id={titleId} className="text-lg font-semibold text-slate-900">{title}</h2>
                {description && <div className="mt-1 text-sm text-slate-500">{description}</div>}
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label={common.close}>
                <X />
              </Button>
            </header>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
            {footer && <footer className="border-t border-slate-100 p-4">{footer}</footer>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
