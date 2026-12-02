"use client";

import { Building2, CalendarClock, FileText, MessageSquareText, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { Badge, Button, Drawer, ProgressBar, RelativeTime, SelectField, TextAreaField, TextField, buttonStyles } from "@/shared/ui";
import { draftFollowUps, logActivity } from "../../actions";
import { salesRoutes } from "../../config/routes";
import { ACTIVITY_TYPES, isOpenStage } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { DealDetails } from "../../services";
import type { ActivityType, DealView } from "../../types";
import { activityIcon, followUpIcon } from "../shared/icons";
import { DealStageBadge, QuotationStatusBadge } from "../shared/StatusBadges";
import { useActionRunner } from "../shared/useActionRunner";

type DealDrawerProps = { deal: DealView | null; details: DealDetails | null; onClose: () => void };

export function DealDrawer({ deal, details, onClose }: DealDrawerProps) {
  const { t } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const d = t.pipeline.deal;
  const open = deal ? isOpenStage(deal.stage) : false;

  return (
    <Drawer
      open={Boolean(deal)}
      onClose={onClose}
      title={deal?.title}
      description={deal && <span className="inline-flex items-center gap-1.5"><Building2 className="size-3.5" />{deal.client}</span>}
      footer={
        deal && open && (
          <div className="flex flex-wrap gap-2">
            <Link href={salesRoutes.newQuotationForDeal(deal.id)} className={buttonStyles({ variant: "secondary" })}>
              <FileText />{d.newQuotation}
            </Link>
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => run(() => draftFollowUps([deal.id]), { success: t.pipeline.toast.drafted })}
            >
              <Sparkles />{d.draftFollowUp}
            </Button>
          </div>
        )
      }
    >
      {deal && details && <DealDetailsBody key={deal.id} deal={deal} details={details} />}
    </Drawer>
  );
}

function DealDetailsBody({ deal, details }: { deal: DealView; details: DealDetails }) {
  const { t, fmt } = useSalesI18n();
  const d = t.pipeline.deal;
  const open = isOpenStage(deal.stage);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <DealStageBadge stage={deal.stage} />
          {deal.stage === "lost" && deal.lostReason && <Badge tone="neutral">{t.status.lostReason[deal.lostReason]}</Badge>}
        </div>
        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
          <Info label={d.value} value={<bdi className="font-bold tabular-nums text-primary-700">{fmt.money(deal.value)}</bdi>} />
          <Info label={d.owner} value={deal.owner} />
          <Info label={d.expectedClose} value={fmt.date(deal.expectedClose)} />
          <Info label={d.lastActivity} value={deal.lastActivityAt ? <RelativeTime iso={deal.lastActivityAt} /> : d.noActivityYet} />
          {details.lead && <Info label={d.lead} value={`${details.lead.name}`} />}
        </dl>
        {open && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-500">
              <span>{d.probability}</span>
              <span className="font-medium tabular-nums text-slate-700">{fmt.percent(deal.probability, 0)}</span>
            </div>
            <ProgressBar value={deal.probability} label={d.probability} />
          </div>
        )}
        {deal.stage === "lost" && deal.lostNote && <p className="rounded-lg bg-slate-50 p-2.5 text-sm text-slate-600">“{deal.lostNote}”</p>}
      </section>

      {details.customer && (
        <section className="flex items-start justify-between gap-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900" data-testid="deal-customer">
          <div>
            <p className="flex items-center gap-2 font-semibold"><Building2 className="size-4" />{d.customer}: {details.customer.name}</p>
            <p className="mt-0.5 text-xs text-emerald-800/80">{d.customerHint}</p>
          </div>
          <Link href={salesRoutes.customers} className="shrink-0 text-xs font-medium underline-offset-2 hover:underline">{d.openCustomers}</Link>
        </section>
      )}

      {open && <ActivityForm dealId={deal.id} />}

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">{d.activities}</h3>
        {details.activities.length === 0 ? (
          <p className="text-sm text-slate-500">{d.noActivities}</p>
        ) : (
          <ol className="relative space-y-3 border-s border-slate-200 ps-4">
            {details.activities.map((activity) => {
              const Icon = activityIcon[activity.type];
              return (
                <li key={activity.id} className="relative">
                  <span className="absolute -start-[25px] top-0.5 flex size-[18px] items-center justify-center rounded-full bg-white ring-1 ring-slate-200">
                    <Icon className="size-3 text-slate-500" />
                  </span>
                  <p className="text-sm text-slate-800">{activity.summary}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {t.status.activityType[activity.type]} • {activity.by} • <RelativeTime iso={activity.at} />
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">{d.followUps}</h3>
        {details.followUps.length === 0 ? (
          <p className="text-sm text-slate-500">{d.noFollowUps}</p>
        ) : (
          <ul className="space-y-2">
            {details.followUps.map((f) => {
              const Icon = followUpIcon[f.type];
              return (
                <li key={f.id} className={cn("flex items-center gap-2.5 rounded-lg border border-slate-100 p-2.5 text-sm", f.done && "opacity-60")}>
                  <Icon className="size-4 text-slate-400" />
                  <span className={cn("flex-1", f.done && "line-through")}>{f.title}</span>
                  <RelativeTime iso={f.dueAt} className="text-xs text-slate-500" />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">{d.quotations}</h3>
        {details.quotations.length === 0 ? (
          <p className="text-sm text-slate-500">{d.noQuotations}</p>
        ) : (
          <ul className="space-y-2">
            {details.quotations.map((q) => (
              <li key={q.id}>
                <Link href={salesRoutes.quotation(q.id)} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5 text-sm hover:bg-slate-50">
                  <FileText className="size-4 text-slate-400" />
                  <span className="font-medium text-slate-900" dir="ltr">{q.id}</span>
                  <QuotationStatusBadge status={q.status} />
                  <bdi className="ms-auto font-semibold tabular-nums text-slate-900">{fmt.money(q.totals.total)}</bdi>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 truncate text-slate-800">{value}</dd>
    </div>
  );
}

function ActivityForm({ dealId }: { dealId: string }) {
  const { t, common } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const [openForm, setOpenForm] = useState(false);
  const [type, setType] = useState<ActivityType>("call");
  const [summary, setSummary] = useState("");
  const [next, setNext] = useState("");
  const d = t.pipeline.deal;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(() => logActivity(dealId, { type, summary, nextFollowUpAt: next || undefined }), {
      success: next ? t.pipeline.toast.activityWithFollowUp : t.pipeline.toast.activity,
      onSuccess: () => {
        setSummary("");
        setNext("");
        setOpenForm(false);
      },
    });
  };

  if (!openForm) {
    return (
      <Button className="w-full" onClick={() => setOpenForm(true)}>
        <Plus />{d.logActivity}
      </Button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-primary-100 bg-primary-50/40 p-3" data-testid="activity-form">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><MessageSquareText className="size-4" />{d.logActivity}</div>
      <SelectField label={d.activityType} value={type} onChange={(e) => setType(e.target.value as ActivityType)} options={ACTIVITY_TYPES.map((a) => ({ value: a, label: t.status.activityType[a] }))} />
      <TextAreaField label={d.summary} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder={d.summaryPlaceholder} rows={2} required />
      <TextField label={d.nextFollowUp} type="datetime-local" value={next} onChange={(e) => setNext(e.target.value)} />
      <div className="flex gap-2">
        <Button type="submit" disabled={pending} className="flex-1"><CalendarClock />{d.saveActivity}</Button>
        <Button variant="ghost" onClick={() => setOpenForm(false)}>{common.cancel}</Button>
      </div>
    </form>
  );
}
