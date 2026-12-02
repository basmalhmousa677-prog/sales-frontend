"use client";

import { CalendarClock, CircleAlert, ScrollText, Settings2, ShieldCheck, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { AppShell, type ShellLink, type ShellNotification, type ShellTenant } from "@/shared/layout";
import { getSalesBrand, getSalesNavigation } from "../../config/navigation";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import type { NavCounts } from "../../services";

type SalesShellProps = {
  children: ReactNode;
  tenant: ShellTenant;
  features: string[];
  counts: NavCounts;
};

/** Binds the shared AppShell to the sales module's brand, sidebar and badges. */
export function SalesShell({ children, tenant, features, counts }: SalesShellProps) {
  const { t, fmt } = useSalesI18n();
  const a = t.dashboard.attention;
  const n = t.notifications;

  // What needs attention, most urgent first; each one links to the screen that resolves it.
  const notifications: ShellNotification[] = [];
  if (counts.pendingApprovals)
    notifications.push({ id: "approvals", icon: <ShieldCheck />, tone: "warning", title: a.approvals(counts.pendingApprovals), description: n.approvals, href: salesRoutes.approvals, urgent: true });
  if (counts.overdueFollowUps)
    notifications.push({ id: "overdue", icon: <CircleAlert />, tone: "danger", title: a.overdue(counts.overdueFollowUps), description: n.overdue, href: salesRoutes.followUps, urgent: true });
  if (counts.todayFollowUps)
    notifications.push({ id: "today", icon: <CalendarClock />, tone: "info", title: a.today(counts.todayFollowUps), description: n.today, href: salesRoutes.followUps, urgent: true });
  if (counts.nextForecast)
    notifications.push({
      id: "forecast",
      icon: <TrendingUp />,
      tone: "primary",
      title: a.forecast(fmt.month(counts.nextForecast.month, "long"), fmt.money(counts.nextForecast.value)),
      description: n.forecast,
      href: salesRoutes.forecast,
    });

  const userLinks: ShellLink[] = [
    { icon: <Settings2 />, tone: "primary", title: t.nav.settings, description: n.settings, href: salesRoutes.settings },
    { icon: <ShieldCheck />, tone: "warning", title: t.nav.approvals, description: n.approvalsLink, href: salesRoutes.approvals },
    { icon: <ScrollText />, tone: "violet", title: t.nav.audit, description: n.audit, href: salesRoutes.audit },
  ];

  return (
    <AppShell brand={getSalesBrand(t)} navigation={getSalesNavigation({ t, features, counts })} tenant={tenant} notifications={notifications} userLinks={userLinks}>
      {children}
    </AppShell>
  );
}
