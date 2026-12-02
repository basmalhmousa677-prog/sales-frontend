"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import type { Locale } from "@/shared/i18n/config";
import { I18nProvider } from "@/shared/i18n/client";
import { ToastProvider } from "@/shared/ui/Toast";

/** App-wide client providers (auth, query client… go here as the platform grows). */
export function AppProviders({ locale, currency, children }: { locale: Locale; currency: string; children: ReactNode }) {
  return (
    <I18nProvider locale={locale} currency={currency}>
      {/* Respect the OS "reduce motion" setting for every animation in the app. */}
      <MotionConfig reducedMotion="user">
        <ToastProvider>{children}</ToastProvider>
      </MotionConfig>
    </I18nProvider>
  );
}
