"use client";

import { Bot, Check, RotateCcw, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Fragment, startTransition, useOptimistic, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { EASE_OUT } from "@/shared/motion";
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, Pagination, RelativeTime, SearchInput, SegmentedControl, usePagination, useToast } from "@/shared/ui";
import { toggleFollowUp } from "../../actions";
import { useSalesI18n } from "../../i18n/client";
import type { FollowUp, Ref, StaleDeal } from "../../types";
import { followUpIcon } from "../shared/icons";
import { FollowUpAgentPanel } from "./FollowUpAgentPanel";
import { FollowUpFormModal } from "./FollowUpFormModal";

type Group = "overdue" | "today" | "upcoming" | "done";
type Filter = "all" | Group;

const GROUPS: Group[] = ["overdue", "today", "upcoming", "done"];
/** One colour per group: the row's start bar, its icon and the group heading. */
const GROUP_TONE: Record<Group, { bar: string; soft: string; text: string }> = {
  overdue: { bar: "bg-rose-500", soft: "bg-rose-50", text: "text-rose-600" },
  today: { bar: "bg-amber-500", soft: "bg-amber-50", text: "text-amber-600" },
  upcoming: { bar: "bg-sky-500", soft: "bg-sky-50", text: "text-sky-600" },
  done: { bar: "bg-emerald-500", soft: "bg-emerald-50", text: "text-emerald-600" },
};

function groupOf(followUp: FollowUp, now: number, endOfDay: number): Group {
  if (followUp.done) return "done";
  const due = new Date(followUp.dueAt).getTime();
  if (due < now) return "overdue";
  if (due <= endOfDay) return "today";
  return "upcoming";
}

type FollowUpsViewProps = { followUps: FollowUp[]; relatedOptions: Ref[]; now: number; stale: StaleDeal[]; staleAfterDays: number };

/** Same layout as the leads page: header, then one card with a filter, search and the list. */
export function FollowUpsView({ followUps, relatedOptions, now, stale, staleAfterDays }: FollowUpsViewProps) {
  const { t, common } = useSalesI18n();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState({ open: false, key: 0 });
  const [optimistic, toggleOptimistic] = useOptimistic(followUps, (state, id: string) =>
    state.map((f) => (f.id === id ? { ...f, done: !f.done } : f)),
  );
  const f = t.followUps;

  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  const grouped = Object.fromEntries(GROUPS.map((g) => [g, [] as FollowUp[]])) as Record<Group, FollowUp[]>;
  for (const item of optimistic) grouped[groupOf(item, now, endOfDay.getTime())].push(item);
  grouped.done.reverse();

  const q = query.trim().toLowerCase();
  const matches = (item: FollowUp) => !q || item.title.toLowerCase().includes(q) || (item.related?.label.toLowerCase().includes(q) ?? false);
  // One ordered list (overdue → today → upcoming → done) so the pages follow the groups.
  const rows = (filter === "all" ? GROUPS : [filter]).flatMap((group) => grouped[group].filter(matches).map((item) => ({ item, group })));
  const pagination = usePagination(rows);

  const filterOptions = [
    { value: "all" as Filter, label: common.all, count: optimistic.length },
    ...GROUPS.map((group) => ({ value: group as Filter, label: f.groups[group], count: grouped[group].length })),
  ];

  const toggle = (followUp: FollowUp) =>
    startTransition(async () => {
      toggleOptimistic(followUp.id);
      const result = await toggleFollowUp(followUp.id);
      if (!result.ok) toast({ title: t.errors[result.error], tone: "error" });
      else toast({ title: followUp.done ? f.toast.undone : f.toast.done });
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title={f.title}
        description={f.progressHint(grouped.done.length, optimistic.length)}
        actions={
          <Button onClick={() => setModal((m) => ({ open: true, key: m.key + 1 }))}>
            <Plus />{f.new}
          </Button>
        }
      >
        <FollowUpAgentPanel stale={stale} staleAfterDays={staleAfterDays} />
      </PageHeader>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} />
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={f.search} aria-label={f.search} className="w-full lg:w-72" />
        </div>

        <ul className="divide-y divide-slate-100">
          <AnimatePresence initial={false}>
            {pagination.pageRows.map(({ item, group }, index) => {
              const firstOfGroup = index === 0 || pagination.pageRows[index - 1].group !== group;
              return (
                <Fragment key={item.id}>
                  {firstOfGroup && (
                    <li className="flex items-center gap-2 bg-slate-50/80 px-5 py-2">
                      <span className={cn("size-2 rounded-full", GROUP_TONE[group].bar)} />
                      <h2 className={cn("text-xs font-semibold", GROUP_TONE[group].text)}>{f.groups[group]}</h2>
                      <span className="text-xs tabular-nums text-slate-400">{grouped[group].length}</span>
                    </li>
                  )}
                  <FollowUpRow followUp={item} group={group} onToggle={() => toggle(item)} />
                </Fragment>
              );
            })}
          </AnimatePresence>
        </ul>
        {rows.length === 0 && <EmptyState title={f.empty} />}
        <Pagination {...pagination} onChange={pagination.setPage} />
      </Card>

      <FollowUpFormModal key={modal.key} open={modal.open} onClose={() => setModal((m) => ({ ...m, open: false }))} relatedOptions={relatedOptions} />
    </div>
  );
}

function FollowUpRow({ followUp, group, onToggle }: { followUp: FollowUp; group: Group; onToggle: () => void }) {
  const { t } = useSalesI18n();
  const Icon = followUpIcon[followUp.type];
  const tone = GROUP_TONE[group];
  return (
    <motion.li
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
      className="relative flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50/70"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={followUp.done ? t.followUps.markUndone : t.followUps.markDone}
        title={followUp.done ? t.followUps.markUndone : t.followUps.markDone}
        className={cn(
          "inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-all",
          followUp.done
            ? "border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600"
            : "border-slate-300 bg-white text-transparent hover:border-emerald-400 hover:text-emerald-500",
        )}
      >
        {followUp.done ? <RotateCcw className="size-3.5" /> : <Check className="size-3.5" />}
      </button>

      <span className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-lg", tone.soft, tone.text, followUp.done && "opacity-50")}>
        <Icon className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-medium text-slate-900", followUp.done && "text-slate-400 line-through")}>{followUp.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          {followUp.related && <span className="truncate">{followUp.related.label}</span>}
          {followUp.related && <span className="text-slate-300">•</span>}
          <span>{t.status.followUpType[followUp.type]}</span>
          {followUp.createdBy === "agent" && (
            <Badge tone="violet" className="px-1.5 py-0 text-[11px]"><Bot className="size-3" />{t.followUps.byAgent}</Badge>
          )}
        </div>
      </div>

      <RelativeTime iso={followUp.dueAt} className={cn("hidden shrink-0 text-xs font-medium sm:block", group === "overdue" ? "text-rose-600" : "text-slate-500")} />
      <span className="hidden w-32 shrink-0 items-center justify-end gap-2 text-xs text-slate-600 md:flex">
        <span className="truncate">{followUp.owner}</span>
        <Avatar name={followUp.owner} size="sm" />
      </span>
    </motion.li>
  );
}
