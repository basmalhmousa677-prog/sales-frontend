import { Briefcase, Building2, CalendarCheck, FileText, LayoutDashboard, ScrollText, Settings2, ShieldCheck, SquareKanban, TrendingUp, Users } from "lucide-react";
import type { NavItem, NavSection, ShellBrand } from "@/shared/layout";
import type { SalesMessages } from "../i18n";
import { salesRoutes } from "./routes" ;

export function getSalesBrand(t: SalesMessages): ShellBrand {
  return { name: "Nawah", module: t.module };
}

type NavInput = { t: SalesMessages; features: string[]; counts: { pendingApprovals: number; overdueFollowUps: number } };

/**
 * Sidebar for the sales module. Items whose feature isn't enabled
 * for the current company are hidden. Add a page = add one line.
 */
export function getSalesNavigation({ t, features, counts }: NavInput): NavSection[] {
  const enabled = (feature?: string) => !feature || features.includes(feature);

  const sections: { title: string; items: (NavItem & { feature?: string })[] }[] = [
    {
      title: t.nav.overview,
      items: [
        { label: t.nav.dashboard, href: salesRoutes.dashboard, icon: LayoutDashboard },
        { label: t.nav.forecast, href: salesRoutes.forecast, icon: TrendingUp, feature: "sales.forecast" },
      ],
    },
    {
      title: t.nav.management,
      items: [
        { label: t.nav.leads, href: salesRoutes.leads, icon: Users },
        { label: t.nav.pipeline, href: salesRoutes.pipeline, icon: SquareKanban },
        { label: t.nav.quotations, href: salesRoutes.quotations, icon: FileText },
        { label: t.nav.followUps, href: salesRoutes.followUps, icon: CalendarCheck, badge: counts.overdueFollowUps, badgeTone: "danger" },
        { label: t.nav.customers, href: salesRoutes.customers, icon: Building2 },
        { label: t.nav.leads, href: salesRoutes.pipeline, icon: SquareKanban },
        { label: t.nav.hrEmployees, href: salesRoutes.hrEmployees, icon: Users },
        { label: t.nav.hrLeaves, href: "/hr/leaves", icon: CalendarCheck },
    ],
  },
  {
    title: t.nav.ai,
    items: [
      { label: t.nav.approvals, href: salesRoutes.approvals, icon: ShieldCheck, feature: "sales.approvals" },
      { label: t.nav.audit, href: salesRoutes.audit, icon: ScrollText, feature: "sales.audit" },
      { label: t.nav.settings, href: salesRoutes.settings, icon: Settings2 },
      { label: t.nav.hrRecruitment, href: "/hr/recruitment", icon: Briefcase },
    ],
  },
];

return sections
  .map((section) => ({
    title: section.title,
    items: section.items.filter((item) => enabled(item.feature)),
  }))
  .filter((section) => section.items.length > 0);
}