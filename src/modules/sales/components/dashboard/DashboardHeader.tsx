"use client";

import { CalendarDays, Plus } from "lucide-react";
import Link from "next/link";
import { PageHeader, buttonStyles } from "@/shared/ui";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";

export function DashboardHeader() {
  const { t } = useSalesI18n();
  return (
    <PageHeader
      title={t.dashboard.title}
      description={t.dashboard.description}
      actions={
        <>
          <span className={buttonStyles({ variant: "secondary", className: "pointer-events-none" })}>
            <CalendarDays />
            {t.dashboard.period}
          </span>
          <Link href={salesRoutes.newQuotation} className={buttonStyles()}>
            <Plus />
            {t.dashboard.newQuotation}
          </Link>
        </>
      }
    />
  );
}
