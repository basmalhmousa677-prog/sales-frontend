"use client";

import { Briefcase, CalendarX2, Percent, ThumbsDown, Trophy, Wallet } from "lucide-react";
import Link from "next/link";
import { Stagger, StaggerItem } from "@/shared/motion";
import { StatCard, type StatCardProps } from "@/shared/ui";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import type { DashboardData } from "../../services";

export function KpiGrid({ kpis }: { kpis: DashboardData["kpis"] }) {
  const { t, fmt } = useSalesI18n();
  const k = t.dashboard.kpi;
  const topReason = kpis.lost.topReason ? t.status.lostReason[kpis.lost.topReason] : null;

  // Which KPIs show, in what order, with which icon — edit this list to change the row.
  const cards: (StatCardProps & { key: string; href?: string })[] = [
    { key: "revenue", label: k.revenue, value: kpis.revenue, format: "currency", icon: <Wallet />, tone: "primary", delta: kpis.revenueDelta, deltaLabel: k.vsLastMonth },
    { key: "pipeline", label: k.pipeline, value: kpis.pipelineValue, format: "currency", icon: <Briefcase />, tone: "violet", hint: `${k.openDeals(kpis.openDeals)} • ${k.weighted(fmt.money(kpis.weightedValue))}`, href: salesRoutes.pipeline },
    { key: "won", label: k.won, value: kpis.won.value, format: "currency", icon: <Trophy />, tone: "success", hint: k.wonHint(kpis.won.count) },
    { key: "lost", label: k.lost, value: kpis.lost.value, format: "currency", icon: <ThumbsDown />, tone: "neutral", hint: k.lostHint(kpis.lost.count, topReason) },
    { key: "overdue", label: k.overdue, value: kpis.overdueFollowUps, format: "number", icon: <CalendarX2 />, tone: kpis.overdueFollowUps ? "danger" : "success", hint: k.overdueHint, href: salesRoutes.followUps },
    { key: "winRate", label: k.winRate, value: kpis.winRate, format: "percent", icon: <Percent />, tone: "info", hint: k.wonOfAll },
  ];

  return (
    <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6" data-testid="kpi-grid">
      {cards.map(({ key, href, ...card }) => (
        <StaggerItem key={key}>
          {href ? (
            <Link href={href} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-100">
              <StatCard {...card} />
            </Link>
          ) : (
            <StatCard {...card} />
          )}
        </StaggerItem>
      ))}
    </Stagger>
  );
}
