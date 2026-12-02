export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export type Direction = "rtl" | "ltr";

export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_COOKIE = "nawah-locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function directionOf(locale: Locale): Direction {
  return locale === "ar" ? "rtl" : "ltr";
}

/** A value that exists in both languages, e.g. a company name. */
export type Localized = Record<Locale, string>;
