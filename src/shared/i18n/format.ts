import type { Locale } from "./config";

/**
 * Locale-aware formatters. Get them from `useI18n()` (client) or `getI18n()` (server).
 * Arabic keeps Latin digits, as used in Jordan.
 */

export type ValueFormat = "number" | "currency" | "compactCurrency" | "percent";

const INTL_LOCALE: Record<Locale, string> = { ar: "ar-JO-u-nu-latn", en: "en-GB" };

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 60 * 60 * 24 * 365],
  ["month", 60 * 60 * 24 * 30],
  ["week", 60 * 60 * 24 * 7],
  ["day", 60 * 60 * 24],
  ["hour", 60 * 60],
  ["minute", 60],
];

export function createFormatters(locale: Locale, currency = "JOD") {
  const intl = INTL_LOCALE[locale];

  const number = (value: number, decimals = 0) =>
    new Intl.NumberFormat(intl, { maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(value);

  const money = (value: number, decimals = 0) =>
    new Intl.NumberFormat(intl, {
      style: "currency",
      currency,
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    }).format(value);

  const compactMoney = (value: number) =>
    new Intl.NumberFormat(intl, { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(value);

  const percent = (value: number, decimals = 1) => `${number(value, decimals)}%`;

  const date = (iso: string, options?: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intl, { day: "numeric", month: "short", year: "numeric", ...options }).format(new Date(iso));

  const dateTime = (iso: string) =>
    new Intl.DateTimeFormat(intl, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

  /** "2026-06" → "حزيران" / "Jun" */
  const month = (isoMonth: string, style: "long" | "short" = "short") =>
    new Intl.DateTimeFormat(intl, { month: locale === "ar" ? "long" : style }).format(new Date(`${isoMonth}-15T00:00:00`));

  const relative = (iso: string, now: number = Date.now()) => {
    const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
    // Same Latin-digit locale as everything else, so server and browser output match.
    const rtf = new Intl.RelativeTimeFormat(intl, { numeric: "auto" });
    for (const [unit, unitSeconds] of RELATIVE_UNITS) {
      if (Math.abs(seconds) >= unitSeconds) return rtf.format(Math.round(seconds / unitSeconds), unit);
    }
    return rtf.format(0, "minute");
  };

  const value = (v: number, format: ValueFormat = "number") => {
    switch (format) {
      case "currency":
        return money(v);
      case "compactCurrency":
        return compactMoney(v);
      case "percent":
        return percent(v);
      default:
        return number(v);
    }
  };

  return { number, money, compactMoney, percent, date, dateTime, month, relative, value };
}

export type Formatters = ReturnType<typeof createFormatters>;
