import type { Metadata } from "next";
import { Cairo, Roboto } from "next/font/google";
import { getI18n } from "@/shared/i18n/server";
import { AppProviders } from "@/shared/providers/AppProviders";
import { getCurrentCompany } from "@/shared/tenant/server";
import "./globals.css";

// Cairo for Arabic, Roboto for English. Both load so mixed text (e.g. Arabic names
// in the English UI) still renders well; globals.css picks the order by <html lang>.
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap" });
const roboto = Roboto({ subsets: ["latin"], variable: "--font-roboto", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Nawah", template: "%s | Nawah" },
  description: "Nawah — AI agents for SME departments",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [{ locale, dir }, company] = await Promise.all([getI18n(), getCurrentCompany()]);

  return (
    <html lang={locale} dir={dir} className={`${cairo.variable} ${roboto.variable}`}>
      <body className="font-sans">
        <AppProviders locale={locale} currency={company.currency}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
