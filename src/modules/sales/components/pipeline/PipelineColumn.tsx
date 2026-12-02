"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { toneStyles } from "@/shared/ui";
import { dealStageTone, isOpenStage } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { DealStage, DealView } from "../../types";

type PipelineColumnProps = {
  stage: DealStage;
  deals: DealView[];
  probability: number;
  /** Share of the open pipeline value in this stage (0–100), drawn as a thin bar. */
  share?: number;
  children: ReactNode;
  className?: string;
};

export function PipelineColumn({ stage, deals, probability, share, children, className }: PipelineColumnProps) {
  const { t, fmt } = useSalesI18n();
  const total = deals.reduce((sum, deal) => sum + deal.value, 0);
  const weighted = deals.reduce((sum, deal) => sum + (deal.value * deal.probability) / 100, 0);
  const open = isOpenStage(stage);
  const tone = toneStyles[dealStageTone[stage]];

  return (
    <section className={cn("flex min-w-0 flex-col rounded-xl border border-slate-100 bg-slate-50/70", className)} data-testid={`stage-${stage}`}>
      <header className="space-y-2 rounded-t-xl border-b border-slate-100 bg-white px-3.5 pb-3 pt-3.5">
        <div className="flex items-center gap-2">
          <span className={cn("size-2 rounded-full", tone.dot)} />
          <h2 className="text-sm font-semibold text-slate-800">{t.status.stage[stage]}</h2>
          <span className={cn("rounded-full px-1.5 text-[11px] font-semibold tabular-nums", tone.soft, tone.text)}>{deals.length}</span>
          {open && <span className="ms-auto text-[11px] font-medium tabular-nums text-slate-400">{fmt.percent(probability, 0)}</span>}
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <bdi className="text-lg font-bold tabular-nums text-slate-900">{fmt.money(total)}</bdi>
          {open && (
            <span className="text-[11px] text-slate-500">
              {t.pipeline.weighted} <bdi className="font-medium tabular-nums text-slate-700">{fmt.money(weighted)}</bdi>
            </span>
          )}
        </div>
        {share !== undefined && (
          <div className="h-1 overflow-hidden rounded-full bg-slate-200/70">
            <div className={cn("h-full rounded-full transition-all duration-500", tone.solid)} style={{ width: `${Math.max(share, deals.length ? 4 : 0)}%` }} />
          </div>
        )}
      </header>

      <div className="flex max-h-[calc(100dvh-20rem)] min-h-40 flex-1 flex-col gap-2.5 overflow-y-auto p-2.5 [&>*]:shrink-0 [scrollbar-width:thin]">
        {children}
        {deals.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/60 p-6 text-xs text-slate-400">
            {t.pipeline.empty}
          </div>
        )}
      </div>
    </section>
  );
}
