"use client";

import { Bot } from "lucide-react";
import { Card, CardHeader, IconTile, RelativeTime } from "@/shared/ui";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import type { AuditEntry } from "../../types";
import { auditVisual } from "../shared/icons";
import { ViewAllLink } from "./PipelineSummary";

/** Latest audit entries: one source of truth for "what happened". */
export function ActivityFeed({ entries }: { entries: AuditEntry[] }) {
  const { t } = useSalesI18n();
  return (
    <Card className="h-full">
      <CardHeader title={t.dashboard.activity} description={t.dashboard.activityDescription} action={<ViewAllLink href={salesRoutes.audit} />} />
      <ol className="relative space-y-1 p-5">
        {entries.map((entry, index) => {
          const { icon: Icon, tone } = auditVisual(entry.action);
          return (
            <li key={entry.id} className="relative flex gap-3 pb-4">
              {index < entries.length - 1 && <span className="absolute start-4 top-9 h-[calc(100%-1.75rem)] w-px bg-slate-200" aria-hidden />}
              <IconTile icon={<Icon />} tone={tone} size="sm" className="relative z-10 ring-4 ring-white" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">{t.auditActions[entry.action]}</p>
                {entry.target && <p className="truncate text-xs text-slate-500">{entry.target.label}</p>}
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                  {entry.actor.type === "agent" ? (
                    <span className="inline-flex items-center gap-1 text-violet-600"><Bot className="size-3" />{t.agents[entry.actor.agent].name}</span>
                  ) : (
                    entry.actor.name
                  )}
                  <span>•</span>
                  <RelativeTime iso={entry.at} />
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
