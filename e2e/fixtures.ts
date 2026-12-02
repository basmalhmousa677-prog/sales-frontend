import { test as base, expect } from "@playwright/test";
import ar from "../src/modules/sales/i18n/ar";
import en from "../src/modules/sales/i18n/en";

type Locale = "ar" | "en";

/** Each test runs with the project's language cookie and gets that language's strings as `t`. */
export const test = base.extend<{ appLocale: Locale; t: typeof ar }>({
  appLocale: ["ar", { option: true }],
  t: async ({ appLocale }, provide) => {
    await provide(appLocale === "ar" ? ar : en);
  },
  context: async ({ context, appLocale, baseURL }, provide) => {
    const url = baseURL ?? "http://localhost:3000";
    await context.addCookies([
      { name: "nawah-locale", value: appLocale, url },
      { name: "nawah-company", value: "noor-tech", url },
    ]);
    await provide(context);
  },
});

export { expect };

/** Unique suffix so repeated runs against the same dev server don't collide. */
export const uid = () => Math.random().toString(36).slice(2, 7).toUpperCase();
