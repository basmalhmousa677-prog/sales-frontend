"use client";

import { useI18n } from "@/shared/i18n/client";
import { salesMessages } from ".";

/** Sales strings + shared i18n (locale, dir, formatters) for Client Components. */
export function useSalesI18n() {
  const i18n = useI18n();
  return { ...i18n, t: salesMessages[i18n.locale] };
}
