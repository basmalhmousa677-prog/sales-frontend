"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import { Card, CardContent, CardHeader, ProgressBar, toneStyles } from "@/shared/ui";
import { salesRoutes } from "../../config/routes";
import { dealStageTone } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { DashboardData } from "../../services";

export function PipelineSummary({ stages }: { stages: DashboardData["stages"] }) {
  const { t, fmt } = useSalesI18n();
  const maxValue = Math.max(...stages.map((s) => s.value), 1);
  const totalDeals = stages.reduce((sum, s) => sum + s.count, 0);

  return (
    <Card className="h-full">
      <CardHeader title={t.dashboard.byStage} description={t.dashboard.dealsInPipeline(totalDeals)} action={<ViewAllLink href={salesRoutes.pipeline} />} />
      <CardContent className="space-y-5">
        {stages.map((item, index) => {
          const tone = dealStageTone[item.stage];
          const label = t.status.stage[item.stage];
          return (
            <div key={item.stage} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span className={cn("size-2 rounded-full", toneStyles[tone].dot)} />
                  {label}
                  <span className="text-xs font-normal text-slate-400">({item.count})</span>
                </span>
                <bdi className="font-semibold tabular-nums text-slate-900">{fmt.money(item.value)}</bdi>
              </div>
              <ProgressBar value={(item.value / maxValue) * 100} tone={tone} delay={0.3 + index * 0.1} label={label} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function ViewAllLink({ href }: { href: string }) {
  const { t } = useSalesI18n();
  return (
    <Link href={href} className="group inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">
      {t.dashboard.viewAll}
      <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5 ltr:rotate-180 ltr:group-hover:translate-x-0.5" />
    </Link>
  );
}
