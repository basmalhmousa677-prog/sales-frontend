"use client";

import { Sparkles } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/shared/i18n/client";
import { cn } from "@/shared/lib/cn";
import type { NavSection, ShellBrand } from "./types";

type SidebarProps = { brand: ShellBrand; navigation: NavSection[]; onNavigate?: () => void };

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Sizes match the Topbar: 64px header row (h-16), 36px items (h-9), 16px icons. */
export function Sidebar({ brand, navigation, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { common } = useI18n();

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-200/70 px-4">
        <span className="inline-flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 text-white shadow-md shadow-primary-600/25">
          <Sparkles className="size-4" />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold text-slate-900">{brand.name}</p>
          <p className="text-xs text-slate-500">{brand.module}</p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navigation.map((section, index) => (
          <div key={section.title ?? index}>
            {section.title && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{section.title}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors",
                        active ? "text-primary-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active"
                          className="absolute inset-0 rounded-lg bg-primary-50 ring-1 ring-inset ring-primary-100"
                          transition={{ type: "spring", bounce: 0.15, duration: 0.45 }}
                        />
                      )}
                      <Icon className="relative size-4 shrink-0" />
                      <span className="relative flex-1 truncate">{item.label}</span>
                      {!!item.badge && (
                        <span
                          className={cn(
                            "relative min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold tabular-nums text-white",
                            item.badgeTone === "danger" ? "bg-rose-500" : "bg-primary-600",
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="m-3 rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 p-3 text-white">
        <p className="text-xs font-semibold">{common.platformTitle}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-primary-100">{common.platformSubtitle}</p>
      </div>
    </div>
  );
}
