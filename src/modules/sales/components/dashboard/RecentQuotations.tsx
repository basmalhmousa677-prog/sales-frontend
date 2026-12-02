"use client";

import Link from "next/link";
import { Avatar, Card, CardHeader } from "@/shared/ui";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import type { QuotationWithTotals } from "../../services";
import { QuotationStatusBadge } from "../shared/StatusBadges";
import { ViewAllLink } from "./PipelineSummary";

export function RecentQuotations({ quotations }: { quotations: QuotationWithTotals[] }) {
  const { t, fmt } = useSalesI18n();
  return (
    <Card className="h-full">
      <CardHeader title={t.dashboard.recentQuotations} description={t.dashboard.recentQuotationsDescription} action={<ViewAllLink href={salesRoutes.quotations} />} />
      <ul className="divide-y divide-slate-100 p-2">
        {quotations.map((q) => (
          <li key={q.id}>
            <Link href={salesRoutes.quotation(q.id)} className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-slate-50">
              <Avatar name={q.client} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{q.client}</p>
                <p className="text-xs text-slate-500"><span dir="ltr">{q.id}</span> • {fmt.date(q.date, { year: undefined })}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <bdi className="font-semibold tabular-nums text-slate-900">{fmt.money(q.totals.total)}</bdi>
                <QuotationStatusBadge status={q.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
