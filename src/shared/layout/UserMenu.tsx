"use client";

import { Building2, ChevronDown, Languages } from "lucide-react";
import { useTransition } from "react";
import { setLocale } from "@/shared/i18n/actions";
import { useI18n } from "@/shared/i18n/client";
import { cn } from "@/shared/lib/cn";
import { Avatar } from "@/shared/ui";
import { Dropdown, DropdownDivider, DropdownHeader, DropdownItem, DropdownList } from "./Dropdown";
import type { ShellLink } from "./types";

/** The avatar in the top bar: who is signed in, their company, module links and the language. */
export function UserMenu({ links, companyName }: { links: ShellLink[]; companyName: string }) {
  const { locale, common } = useI18n();
  const [pending, startTransition] = useTransition();

  return (
    <Dropdown
      label={common.userMenu}
      testId="user-menu"
      className="w-[min(18rem,calc(100vw-2rem))]"
      trigger={({ open, ...props }) => (
        <button
          type="button"
          {...props}
          aria-label={common.userMenu}
          data-testid="user-menu-button"
          className={cn("flex items-center gap-2.5 rounded-xl py-1 pe-2 ps-1 outline-none transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-primary-300", open && "bg-slate-100")}
        >
          <Avatar name={common.currentUser} />
          <span className="hidden text-start leading-tight xl:block">
            <span className="block text-sm font-semibold text-slate-800">{common.currentUser}</span>
            <span className="block text-xs text-slate-500">{common.currentUserRole}</span>
          </span>
          <ChevronDown className={cn("hidden size-4 text-slate-400 transition-transform xl:block", open && "rotate-180")} />
        </button>
      )}
    >
      <DropdownHeader>
        <div className="flex items-center gap-3">
          <Avatar name={common.currentUser} className="size-11 text-base" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold text-slate-900">{common.currentUser}</p>
            <p className="truncate text-xs text-slate-500">{common.currentUserRole}</p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
              <Building2 className="size-3.5" />
              {companyName}
            </p>
          </div>
        </div>
      </DropdownHeader>

      <DropdownList>
        {links.map((link) => (
          <DropdownItem key={link.href} icon={link.icon} tone={link.tone} title={link.title} description={link.description} href={link.href} />
        ))}
        {links.length > 0 && <DropdownDivider />}
        <DropdownItem
          icon={<Languages />}
          tone="info"
          title={common.language}
          disabled={pending}
          onClick={() => startTransition(() => setLocale(locale === "ar" ? "en" : "ar"))}
          trailing={<span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{common.switchLanguage}</span>}
        />
      </DropdownList>
    </Dropdown>
  );
}
