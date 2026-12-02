"use client";

import { Bot, User } from "lucide-react";
import { startTransition, useState } from "react";
import { Badge, Card, CardHeader, DataTable, EmptyState, IconTile, NativeSelect, PageHeader, ProgressBar, RelativeTime, SegmentedControl, useToast, type Column } from "@/shared/ui";
import { setAgentAutonomy } from "../../actions";
import { useSalesI18n } from "../../i18n/client";
import type { AgentWithUsage } from "../../services";
import type { AuditEntry, Autonomy } from "../../types";
import { agentIcon, auditVisual } from "../shared/icons";
import { AutonomyBadge } from "../shared/StatusBadges";

type ActorFilter = "all" | "agent" | "human";
const AUTONOMY: Autonomy[] = ["rules", "auto", "ask"];

export function AuditView({ agents, entries }: { agents: AgentWithUsage[]; entries: AuditEntry[] }) {
  const { t } = useSalesI18n();
  const [filter, setFilter] = useState<ActorFilter>("all");
  const visible = filter === "all" ? entries : entries.filter((e) => e.actor.type === filter);
  const a = t.audit;

  const columns: Column<AuditEntry>[] = [
    { key: "time", header: a.columns.time, className: "whitespace-nowrap", cell: (e) => <RelativeTime iso={e.at} className="text-slate-500" /> },
    {
      key: "actor",
      header: a.columns.actor,
      cell: (e) =>
        e.actor.type === "agent" ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-violet-700"><Bot className="size-4" />{t.agents[e.actor.agent].name}</span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-slate-700"><User className="size-4 text-slate-400" />{e.actor.name}</span>
        ),
    },
    {
      key: "action",
      header: a.columns.action,
      cell: (e) => {
        const { icon: Icon, tone } = auditVisual(e.action);
        return (
          <div className="flex items-center gap-2">
            <IconTile icon={<Icon />} tone={tone} size="sm" />
            <div>
              <p className="text-slate-800">{t.auditActions[e.action]}</p>
              {e.approvedBy && <p className="text-xs text-emerald-700">{a.approvedBy(e.approvedBy)}</p>}
            </div>
          </div>
        );
      },
    },
    { key: "target", header: a.columns.target, cell: (e) => (e.target ? <span className="text-slate-600">{e.target.label}</span> : <span className="text-slate-300">—</span>) },
    { key: "autonomy", header: a.columns.autonomy, cell: (e) => (e.autonomy ? <AutonomyBadge autonomy={e.autonomy} /> : <span className="text-slate-300">—</span>) },
    { key: "cost", header: a.columns.cost, cell: (e) => (e.costUsd ? <span className="tabular-nums text-slate-600" dir="ltr">${e.costUsd.toFixed(4)}</span> : <span className="text-slate-300">—</span>) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={a.title} description={a.description} />

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">{a.agents}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {agents.map((agent) => <AgentCard key={agent.id} agent={agent} />)}
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-slate-500">
          {AUTONOMY.map((level) => (
            <span key={level} className="inline-flex items-center gap-1.5"><AutonomyBadge autonomy={level} />{t.status.autonomyHint[level]}</span>
          ))}
        </div>
      </section>

      <Card className="overflow-hidden">
        <CardHeader
          title={a.log}
          className="pb-4"
          action={
            <SegmentedControl
              value={filter}
              onChange={setFilter}
              options={(["all", "agent", "human"] as ActorFilter[]).map((value) => ({ value, label: a.filter[value], count: value === "all" ? entries.length : entries.filter((e) => e.actor.type === value).length }))}
            />
          }
        />
        <DataTable columns={columns} rows={visible} getRowKey={(e) => e.id} empty={<EmptyState title={a.empty} />} />
      </Card>
    </div>
  );
}

function AgentCard({ agent }: { agent: AgentWithUsage }) {
  const { t } = useSalesI18n();
  const toast = useToast();
  const Icon = agentIcon[agent.id];
  const usage = agent.monthlyBudgetUsd ? (agent.costUsd / agent.monthlyBudgetUsd) * 100 : 0;

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <IconTile icon={<Icon />} tone="violet" size="sm" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">{t.agents[agent.id].name}</p>
          <p className="text-xs leading-relaxed text-slate-500">{t.agents[agent.id].description}</p>
        </div>
      </div>
      <div className="mt-auto space-y-2">
        <NativeSelect
          aria-label={t.audit.autonomy}
          className="[&_select]:h-8 [&_select]:text-xs"
          value={agent.autonomy}
          onChange={(e) =>
            startTransition(async () => {
              const result = await setAgentAutonomy(agent.id, e.target.value as Autonomy);
              toast(result.ok ? { title: t.audit.autonomyUpdated } : { title: t.errors[result.error], tone: "error" });
            })
          }
          options={AUTONOMY.map((level) => ({ value: level, label: t.status.autonomy[level] }))}
        />
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>{t.audit.tasks(agent.tasks)}</span>
          <Badge tone="neutral" className="text-[11px]">{t.status.model[agent.model]}</Badge>
        </div>
        <ProgressBar value={usage} tone={usage > 80 ? "danger" : "violet"} label={t.agents[agent.id].name} />
        <p className="text-[11px] tabular-nums text-slate-500" dir="ltr">${agent.costUsd.toFixed(3)} / ${agent.monthlyBudgetUsd}</p>
      </div>
    </Card>
  );
}
