import type { Locale } from "@/shared/i18n/config";
import ar, { type SalesMessages } from "./ar";
import en from "./en";

export type { SalesMessages };

export const salesMessages: Record<Locale, SalesMessages> = { ar, en };
