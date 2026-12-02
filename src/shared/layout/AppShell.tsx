"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { useI18n } from "@/shared/i18n/client";
import { EASE_OUT } from "@/shared/motion";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import type { NavSection, ShellBrand, ShellLink, ShellNotification, ShellTenant } from "./types";

type AppShellProps = { brand: ShellBrand; navigation: NavSection[]; tenant: ShellTenant; notifications?: ShellNotification[]; userLinks?: ShellLink[]; children: ReactNode };

/** Page frame used by every module: sidebar (drawer on mobile) + top bar + content. */
export function AppShell({ brand, navigation, tenant, notifications = [], userLinks = [], children }: AppShellProps) {
  const { dir } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = () => setDrawerOpen(false);
  // The sidebar lives on the start edge: right in Arabic, left in English.
  const offscreen = dir === "rtl" ? "100%" : "-100%";

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-e border-slate-200/70 lg:block">
        <Sidebar brand={brand} navigation={navigation} />
      </aside>

      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
              onClick={closeDrawer}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.aside
              className="absolute inset-y-0 start-0 w-60 shadow-2xl"
              initial={{ x: offscreen }}
              animate={{ x: 0 }}
              exit={{ x: offscreen }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
            >
              <Sidebar brand={brand} navigation={navigation} onNavigate={closeDrawer} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={() => setDrawerOpen(true)} tenant={tenant} notifications={notifications} userLinks={userLinks} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
