"use client";

import { ArrowRight, CircleCheck, CircleX, Landmark, Send, ShieldAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Localized } from "@/shared/i18n/config";
import { Button, Card, buttonStyles } from "@/shared/ui";
import { convertQuotationToInvoice, recordQuotationOutcome, submitQuotation } from "../../actions";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import { lineTotal } from "../../lib/quotation-math";
import type { QuotationWithTotals } from "../../services";
import { QuotationStatusBadge } from "../shared/StatusBadges";
import { useActionRunner } from "../shared/useActionRunner";

export function QuotationDetail({ quotation, companyName }: { quotation: QuotationWithTotals; companyName: Localized }) {
  const { t, fmt, locale } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const d = t.quotations.detail;
  const e = t.quotations.editor;
  const q = quotation;

  let actions: ReactNode = null;
  if (q.status === "draft") {
    actions = (
      <Button disabled={pending} onClick={() => run(() => submitQuotation(q.id), { success: (r) => (r.status === "sent" ? t.quotations.toast.sent : t.quotations.toast.pending) })}>
        <Send />{d.send}
      </Button>
    );
  } else if (q.status === "sent") {
    actions = (
      <>
        <Button variant="secondary" disabled={pending} className="hover:text-rose-600" onClick={() => run(() => recordQuotationOutcome(q.id, "rejected"), { success: t.quotations.toast.rejected })}>
          <CircleX />{d.reject}
        </Button>
        <Button disabled={pending} onClick={() => run(() => recordQuotationOutcome(q.id, "accepted"), { success: t.quotations.toast.accepted })}>
          <CircleCheck />{d.accept}
        </Button>
      </>
    );
  } else if (q.status === "accepted") {
    actions = (
      <Button disabled={pending} onClick={() => run(() => convertQuotationToInvoice(q.id), { success: (r) => t.quotations.toast.invoiced(r.invoiceRef) })}>
        <Landmark />{d.toInvoice}
      </Button>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link href={salesRoutes.quotations} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
            <ArrowRight className="size-4 ltr:rotate-180" />{d.back}
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900" dir="ltr">{q.id}</h1>
            <QuotationStatusBadge status={q.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>

      {q.status === "pending_approval" && (
        <Banner tone="amber" icon={<ShieldAlert />} title={d.pendingTitle} description={d.pendingDescription}
          action={<Link href={salesRoutes.approvals} className={buttonStyles({ variant: "secondary", size: "sm" })}>{d.openApprovals}</Link>} />
      )}
      {q.status === "invoiced" && q.invoiceRef && (
        <Banner tone="violet" icon={<Landmark />} title={d.invoicedTitle} description={d.invoicedDescription(q.invoiceRef)} />
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-6 border-b border-slate-100 bg-gradient-to-br from-primary-50/70 to-white p-6 sm:flex-row sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{d.from}</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{companyName[locale]}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{d.billTo}</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{q.client}</p>
            {q.dealId && (
              <Link href={salesRoutes.deal(q.dealId)} className="text-xs font-medium text-primary-600 hover:underline">
                {t.quotations.editor.linkDeal}: <span dir="ltr">{q.dealId}</span>
              </Link>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
            <dt className="text-slate-500">{d.issued}</dt><dd className="font-medium">{fmt.date(q.date)}</dd>
            <dt className="text-slate-500">{d.validUntil}</dt><dd className="font-medium">{fmt.date(q.validUntil)}</dd>
          </dl>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500">
                <th className="px-6 py-3 text-start">{e.description_}</th>
                <th className="px-4 py-3 text-start">{e.quantity}</th>
                <th className="px-4 py-3 text-start">{e.unitPrice}</th>
                <th className="px-6 py-3 text-end">{e.lineTotal}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {q.items.map((item) => (
                <tr key={item.id}>
                  <td className="px-6 py-3 font-medium text-slate-800">{item.description}</td>
                  <td className="px-4 py-3 tabular-nums">{fmt.number(item.quantity)}</td>
                  <td className="px-4 py-3 tabular-nums"><bdi>{fmt.money(item.unitPrice, 3)}</bdi></td>
                  <td className="px-6 py-3 text-end font-semibold tabular-nums"><bdi>{fmt.money(lineTotal(item), 3)}</bdi></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-6 border-t border-slate-100 p-6 sm:flex-row sm:justify-between">
          <div className="max-w-sm text-sm text-slate-600">
            {q.notes && (<><p className="mb-1 font-semibold text-slate-800">{d.notes}</p><p>{q.notes}</p></>)}
          </div>
          <dl className="w-full space-y-2 text-sm sm:w-72">
            <Line label={e.subtotal} value={fmt.money(q.totals.subtotal, 3)} />
            {q.totals.discount > 0 && <Line label={`${e.discountAmount} (${fmt.percent(q.discountPct, 0)})`} value={fmt.money(-q.totals.discount, 3)} />}
            <Line label={e.taxable} value={fmt.money(q.totals.taxable, 3)} />
            <Line label={e.tax(fmt.percent(q.taxRate * 100, 0))} value={fmt.money(q.totals.tax, 3)} />
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <dt>{e.total}</dt><dd className="tabular-nums text-primary-700"><bdi>{fmt.money(q.totals.total, 3)}</bdi></dd>
            </div>
          </dl>
        </div>
      </Card>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium tabular-nums text-slate-900"><bdi>{value}</bdi></dd>
    </div>
  );
}

function Banner({ tone, icon, title, description, action }: { tone: "amber" | "violet"; icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  const styles = tone === "amber" ? "border-amber-200 bg-amber-50 text-amber-900" : "border-violet-200 bg-violet-50 text-violet-900";
  return (
    <div className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${styles}`}>
      <span className="[&_svg]:size-5">{icon}</span>
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm opacity-80">{description}</p>
      </div>
      {action}
    </div>
  );
}
