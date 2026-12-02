"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { directionOf, type Direction, type Locale } from "./config";
import { createFormatters, type Formatters } from "./format";
import { commonMessages, type CommonMessages } from "./messages";

type I18nContextValue = { locale: Locale; dir: Direction; common: CommonMessages; fmt: Formatters };

const I18nContext = createContext<I18nContextValue | null>(null);

/** Only the locale crosses the server→client boundary; messages are picked here. */
export function I18nProvider({ locale, currency, children }: { locale: Locale; currency?: string; children: ReactNode }) {
  const value = useMemo(
    () => ({ locale, dir: directionOf(locale), common: commonMessages[locale], fmt: createFormatters(locale, currency) }),
    [locale, currency],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
