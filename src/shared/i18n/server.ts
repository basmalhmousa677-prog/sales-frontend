import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, directionOf, isLocale, type Locale } from "./config";
import { createFormatters } from "./format";
import { commonMessages } from "./messages";

/** Current locale from the cookie (server only). */
export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/** Shared i18n bundle for Server Components. Modules wrap this with their own messages. */
export async function getI18n(currency?: string) {
  const locale = await getLocale();
  return { locale, dir: directionOf(locale), common: commonMessages[locale], fmt: createFormatters(locale, currency) };
}
