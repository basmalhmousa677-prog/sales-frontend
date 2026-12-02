"use client";

import { Bot, CircleCheck, Clock, Settings2, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { Badge, Button, buttonStyles } from "@/shared/ui";
import { draftFollowUps } from "../../actions";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import type { StaleDeal } from "../../types";
import { AutonomyBadge, DealStageBadge } from "../shared/StatusBadges";
import { useActionRunner } from "../shared/useActionRunner";

/**
 * Follow-up agent ("يسأل أولاً"), shown inside the page header: rules find the stale deals,
 * the agent drafts a message in the client's language, and every draft waits for approval.
 */
export function FollowUpAgentPanel({ stale, staleAfterDays }: { stale: StaleDeal[]; staleAfterDays: number }) {
  const { t, fmt } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const a = t.followUps.agent;
  const draftable = stale.filter((s) => !s.hasPendingDraft);

  return (
    <section className="space-y-4" data-testid="followup-agent">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600"><Bot className="size-5" /></span>
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
              {a.title} <AutonomyBadge autonomy="ask" />
              {stale.length === 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CircleCheck className="size-3.5" />{a.none}
                </span>
              )}
            </h2>
            <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-500">{a.description(staleAfterDays)}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={salesRoutes.settings} className={buttonStyles({ variant: "ghost", size: "sm" })}><Settings2 />{a.settings}</Link>
          <Link href={salesRoutes.approvals} className={buttonStyles({ variant: "secondary", size: "sm" })}><ShieldCheck />{a.openApprovals}</Link>
          <Button size="sm" disabled={pending || draftable.length === 0} onClick={() => run(() => draftFollowUps(), { success: (data) => a.drafted(data.count) })}>
            <Sparkles />{a.draftAll}
          </Button>
        </div>
      </div>

      {stale.length > 0 && (
        <ul className="grid gap-2 md:grid-cols-2">
          {stale.map(({ deal, reason, days, hasPendingDraft }) => (
            <li key={deal.id} className="flex items-center gap-3 rounded-xl border border-slate-200/70 bg-white/80 p-3 transition-colors hover:bg-white" data-testid={`stale-${deal.id}`}>
              <div className="min-w-0 flex-1">
                <Link href={salesRoutes.deal(deal.id)} className="block truncate text-sm font-medium text-slate-900 hover:text-primary-700">
                  {deal.title} — {deal.client}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <DealStageBadge stage={deal.stage} />
                  <span className={reason === "overdueFollowUp" ? "inline-flex items-center gap-1 text-rose-600" : "inline-flex items-center gap-1 text-amber-600"}>
                    <Clock className="size-3.5" />{a.reason[reason](days)}
                  </span>
                  <bdi className="tabular-nums text-slate-500">{fmt.money(deal.value)}</bdi>
                  {deal.language === "en" && <Badge tone="info">EN</Badge>}
                </div>
              </div>
              {hasPendingDraft ? (
                <Badge tone="warning">{a.pending}</Badge>
              ) : (
                <Button variant="secondary" size="sm" disabled={pending} onClick={() => run(() => draftFollowUps([deal.id]), { success: (data) => a.drafted(data.count) })}>
                  <Sparkles />{a.draft}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
