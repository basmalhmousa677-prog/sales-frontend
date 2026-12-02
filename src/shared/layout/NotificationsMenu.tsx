"use client";

import { Bell, PartyPopper } from "lucide-react";
import { useI18n } from "@/shared/i18n/client";
import { cn } from "@/shared/lib/cn";
import { Dropdown, DropdownHeader, DropdownItem, DropdownList } from "./Dropdown";
import type { ShellNotification } from "./types";

/**
 * The bell in the top bar. Modules hand it ready-made items (what needs attention
 * + a link to the screen that resolves it); it knows nothing about sales.
 */
export function NotificationsMenu({ items }: { items: ShellNotification[] }) {
  const { common } = useI18n();
  const urgent = items.filter((item) => item.urgent).length;

  return (
    <Dropdown
      label={common.notifications}
      testId="notifications-menu"
      trigger={({ open, ...props }) => (
        <button
          type="button"
          {...props}
          aria-label={urgent ? `${common.notifications} (${urgent})` : common.notifications}
          data-testid="notifications-button"
          className={cn(
            "relative inline-flex size-9 items-center justify-center rounded-xl text-slate-500 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-300 hover:bg-slate-100 hover:text-slate-900 [&_svg]:size-[18px]",
            open && "bg-slate-100 text-slate-900",
          )}
        >
          <Bell />
          {urgent > 0 && (
            <span className="absolute -end-0.5 -top-0.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold tabular-nums text-white ring-2 ring-white">
              {urgent}
            </span>
          )}
        </button>
      )}
    >
      <DropdownHeader aside={urgent > 0 && <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-600">{common.notificationsNew(urgent)}</span>}>
        <p className="text-sm font-semibold text-slate-900">{common.notifications}</p>
      </DropdownHeader>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
          <span className="inline-flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <PartyPopper className="size-5" />
          </span>
          <p className="text-sm font-medium text-slate-700">{common.notificationsEmpty}</p>
        </div>
      ) : (
        <DropdownList>
          {items.map((item) => (
            <DropdownItem key={item.id} icon={item.icon} tone={item.tone} title={item.title} description={item.description} href={item.href} urgent={item.urgent} />
          ))}
        </DropdownList>
      )}
    </Dropdown>
  );
}
