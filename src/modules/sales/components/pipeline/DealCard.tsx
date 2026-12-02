"use client";

import { ArrowLeft, ArrowRight, CalendarDays, Clock, RotateCcw, ThumbsDown, Trophy } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Avatar, RelativeTime, toneStyles } from "@/shared/ui";
import { dealStageTone } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { DealView } from "../../types";

type DealCardProps = {
  deal: DealView;
  /** Days since the last activity, or null when it is recent enough. */
  staleDays: number | null;
  onOpen: () => void;
  onBack?: () => void;
  onAdvance?: () => void;
  onWon?: () => void;
  onLost?: () => void;
};

/** Compact board card: what it is, what it's worth, how likely, and what's next. */
export function DealCard({ deal, staleDays, onOpen, onBack, onAdvance, onWon, onLost }: DealCardProps) {
  const { t, fmt } = useSalesI18n();
  const p = t.pipeline;

  return (
    <motion.article
      layout
      layoutId={`deal-${deal.id}`}
      transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
      className="group relative overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition-all hover:border-primary-200 hover:shadow-card-hover"
      data-testid={`deal-${deal.id}`}
    >
      <span aria-hidden className={cn("absolute inset-y-2 start-0 w-1 rounded-full", toneStyles[dealStageTone[deal.stage]].solid)} />
      <button type="button" onClick={onOpen} className="block w-full p-3.5 pb-2.5 text-start" aria-label={`${p.open_}: ${deal.title}`}>
        <div className="flex items-start gap-2.5">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-primary-700">{deal.title}</h3>
            <p className="truncate text-xs text-slate-500">{deal.client}</p>
          </div>
          <Avatar name={deal.owner} size="sm" />
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <bdi className="text-base font-bold tabular-nums text-slate-900">{fmt.money(deal.value)}</bdi>
          <ProbabilityPill value={deal.probability} label={p.probability} />
        </div>

        <div className="mt-2.5 flex items-center gap-3 overflow-hidden whitespace-nowrap text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3" />
            {fmt.date(deal.expectedClose, { year: undefined })}
          </span>
          {staleDays !== null ? (
            <span className="inline-flex items-center gap-1 font-medium text-amber-600">
              <Clock className="size-3" />
              {p.stale(staleDays)}
            </span>
          ) : (
            deal.lastActivityAt && (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" />
                <RelativeTime iso={deal.lastActivityAt} />
              </span>
            )
          )}
        </div>
      </button>

      <div className="flex items-center gap-0.5 border-t border-slate-100 px-1.5 py-1">
        {onBack && (
          <IconAction label={p.backLabel} onClick={onBack}>
            {/* "Back" points to the start edge: right in Arabic, left in English. */}
            <ArrowRight className="ltr:rotate-180" />
          </IconAction>
        )}
        {onLost && (
          <IconAction label={p.markLost} onClick={onLost} className="hover:bg-rose-50 hover:text-rose-600">
            <ThumbsDown />
          </IconAction>
        )}
        <div className="ms-auto flex items-center gap-0.5">
          {onWon && (
            <IconAction label={p.markWon} onClick={onWon} className="text-emerald-600 hover:bg-emerald-50">
              <Trophy />
            </IconAction>
          )}
          {onAdvance && (
            <button
              type="button"
              onClick={onAdvance}
              aria-label={p.advanceLabel}
              title={p.advanceLabel}
              className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-primary-700 transition-colors hover:bg-primary-50"
            >
              {p.advance}
              <ArrowLeft className="size-3.5 ltr:rotate-180" />
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function ProbabilityPill({ value, label }: { value: number; label: string }) {
  const { fmt } = useSalesI18n();
  const tone = value >= 70 ? "bg-emerald-50 text-emerald-700" : value >= 40 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600";
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums", tone)} title={label}>
      {fmt.percent(value, 0)}
    </span>
  );
}

function IconAction({ label, onClick, className, children }: { label: string; onClick: () => void; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("inline-flex size-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 [&_svg]:size-3.5", className)}
    >
      {children}
    </button>
  );
}

/** One line per decided deal: lighter than a card, still opens the drawer. */
export function ClosedDealRow({ deal, onOpen, onReopen }: { deal: DealView; onOpen: () => void; onReopen: () => void }) {
  const { t, fmt } = useSalesI18n();
  const p = t.pipeline;
  return (
    <motion.article layout layoutId={`deal-${deal.id}`} className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-slate-200/80 bg-white px-3 py-2.5 ps-4 shadow-sm" data-testid={`deal-${deal.id}`}>
      <span aria-hidden className={cn("absolute inset-y-2 start-0 w-1 rounded-full", toneStyles[dealStageTone[deal.stage]].solid)} />
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-start" aria-label={`${p.open_}: ${deal.title}`}>
        <p className="truncate text-sm font-medium text-slate-900 hover:text-primary-700">{deal.title}</p>
        <p className="truncate text-xs text-slate-500">
          {deal.client}
          {deal.stage === "lost" && deal.lostReason && <> • {t.status.lostReason[deal.lostReason]}</>}
          {deal.closedAt && <> • {fmt.date(deal.closedAt, { year: undefined })}</>}
        </p>
      </button>
      <bdi className={cn("shrink-0 text-sm font-semibold tabular-nums", deal.stage === "won" ? "text-emerald-700" : "text-slate-400 line-through decoration-slate-300")}>
        {fmt.money(deal.value)}
      </bdi>
      <IconAction label={p.reopen} onClick={onReopen}>
        <RotateCcw />
      </IconAction>
    </motion.article>
  );
}
