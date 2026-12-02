"use client";

import { Building2, Languages, Menu } from "lucide-react";
import { useTransition } from "react";
import { setLocale } from "@/shared/i18n/actions";
import { useI18n } from "@/shared/i18n/client";
import { setCompany } from "@/shared/tenant/actions";
import { Button, NativeSelect, SearchInput } from "@/shared/ui";
import { NotificationsMenu } from "./NotificationsMenu";
import type { ShellLink, ShellNotification, ShellTenant } from "./types";
import { UserMenu } from "./UserMenu";

type TopbarProps = { onMenuClick: () => void; tenant: ShellTenant; notifications: ShellNotification[]; userLinks: ShellLink[] };

export function Topbar({ onMenuClick, tenant, notifications, userLinks }: TopbarProps) {
  const { locale, common } = useI18n();
  const companyName = tenant.companies.find((company) => company.id === tenant.currentCompanyId)?.name[locale] ?? "";
  const [pending, startTransition] = useTransition();

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
      <div className="flex h-full items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenuClick} aria-label={common.openMenu}>
          <Menu />
        </Button>

        <SearchInput placeholder={common.searchPlaceholder} className="hidden max-w-sm flex-1 md:block" />

        <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
          <div className="relative hidden items-center sm:flex">
            <Building2 className="pointer-events-none absolute start-3 z-10 size-4 text-slate-400" />
            <NativeSelect
              aria-label={common.company}
              className="w-44 [&_select]:h-9 [&_select]:ps-9"
              value={tenant.currentCompanyId}
              disabled={pending}
              onChange={(event) => startTransition(() => setCompany(event.target.value))}
              options={tenant.companies.map((company) => ({ value: company.id, label: company.name[locale] }))}
            />
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="h-9"
            disabled={pending}
            onClick={() => startTransition(() => setLocale(locale === "ar" ? "en" : "ar"))}
            data-testid="language-switch"
          >
            <Languages />
            {common.switchLanguage}
          </Button>

          <NotificationsMenu items={notifications} />

          <div className="border-s border-slate-200 ps-2">
            <UserMenu links={userLinks} companyName={companyName} />
          </div>
        </div>
      </div>
    </header>
  );
}
