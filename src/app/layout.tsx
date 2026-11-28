import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Nawah - Sales",
  description: "Sales Department",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="flex h-screen bg-gray-100">
        {/* القائمة الجانبية */}
        <aside className="w-64 bg-white shadow-md flex flex-col">
          <div className="p-6 text-2xl font-bold text-blue-600 border-b">
            Nawah Sales
          </div>
          <nav className="flex-1 p-4 space-y-2">
            <Link href="/" className="block p-3 rounded hover:bg-gray-50 text-gray-700 font-medium">
              العملاء المحتملين (Leads)
            </Link>
            <Link href="/pipeline" className="block p-3 rounded hover:bg-gray-50 text-gray-700 font-medium">
              لوحة المبيعات (Pipeline)
            </Link>
            <Link href="/quotations" className="block p-3 rounded hover:bg-gray-50 text-gray-700 font-medium">
              عروض الأسعار (Quotations)
            </Link>
            <Link href="/dashboard" className="block p-3 rounded hover:bg-gray-50 text-gray-700 font-medium">
              لوحة التحكم (Dashboard)
            </Link>
          </nav>
        </aside>

        {/* محتوى الصفحة */}
        <main className="flex-1 overflow-auto p-8">
          {children}
        </main>
      </body>
    </html>
  );
}