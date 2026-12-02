"use client";

import { Briefcase, Kanban, List, Percent, SearchX, Target, Trophy } from "lucide-react";
import { LayoutGroup } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { startTransition, useMemo, useOptimistic, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Stagger, StaggerItem } from "@/shared/motion";
import { Avatar, Card, DataTable, EmptyState, NativeSelect, StatCard, type StatCardProps, RelativeTime, SearchInput, SegmentedControl, useToast, type Column } from "@/shared/ui";
import { moveDeal } from "../../actions";
import { salesRoutes } from "../../config/routes";
import { DEAL_STAGES, OPEN_STAGES, isOpenStage } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { PipelineData } from "../../services";
import type { DealStage, DealView, LostReason, OpenDealStage } from "../../types";
import { DealStageBadge } from "../shared/StatusBadges";
import { ClosedDealRow, DealCard } from "./DealCard";
import { DealDrawer } from "./DealDrawer";
import { PipelineHeader } from "./PipelineHeader";
import { LostDealModal } from "./LostDealModal";
import { PipelineColumn } from "./PipelineColumn";

type Move = { id: string; stage: DealStage };
type View = "board" | "list";
type Focus = "all" | "open" | "won" | "lost" | "stale";
const DAY = 86_400_000;

/** Pipeline: a board (default) or a sortable list, with search and owner filter. Moves are optimistic. */
export function PipelineBoard({ data }: { data: PipelineData }) {
  const { t, common } = useSalesI18n();
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("deal");
  const [view, setView] = useState<View>("board");
  const [query, setQuery] = useState("");
  const [owner, setOwner] = useState("");
  const [focus, setFocus] = useState<Focus>("all");
  const [lostFor, setLostFor] = useState<{ deal: DealView; key: number } | null>(null);
  const [optimistic, applyMove] = useOptimistic(data.deals, (state, move: Move) =>
    state.map((deal) => (deal.id === move.id ? { ...deal, stage: move.stage, probability: data.probabilities[move.stage] } : deal)),
  );
  const p = t.pipeline;

  const owners = useMemo(() => [...new Set(data.deals.map((d) => d.owner))].sort(), [data.deals]);
  const staleDays = (deal: DealView) => {
    if (!isOpenStage(deal.stage) || !deal.lastActivityAt) return null;
    const days = Math.floor((data.now - new Date(deal.lastActivityAt).getTime()) / DAY);
    return days >= data.staleAfterDays ? days : null;
  };
  const inFocus = (deal: DealView) =>
    focus === "all" ||
    (focus === "open" && isOpenStage(deal.stage)) ||
    (focus === "stale" && staleDays(deal) !== null) ||
    deal.stage === focus;

  const q = query.trim().toLowerCase();
  const visible = optimistic.filter(
    (d) => inFocus(d) && (!owner || d.owner === owner) && (!q || d.title.toLowerCase().includes(q) || d.client.toLowerCase().includes(q)),
  );

  // The open deal lives in the URL, so a link can open it and Back closes it.
  const openDeal = (id: string | null) => router.replace(id ? salesRoutes.deal(id) : salesRoutes.pipeline, { scroll: false });
  const selected = data.deals.find((d) => d.id === selectedId) ?? null;

  const move = (deal: DealView, stage: DealStage, lost?: { reason: LostReason; note?: string }) =>
    startTransition(async () => {
      applyMove({ id: deal.id, stage });
      const result = await moveDeal(deal.id, stage, lost);
      if (!result.ok) toast({ title: t.errors[result.error], tone: "error" });
      else toast({ title: stage === "won" ? p.toast.won : stage === "lost" ? p.toast.lost : p.toast.moved(t.status.stage[stage]) });
    });

  const step = (deal: DealView, direction: -1 | 1) => {
    const next = OPEN_STAGES[OPEN_STAGES.indexOf(deal.stage as OpenDealStage) + direction];
    if (next) move(deal, next);
  };
  const askLost = (deal: DealView) => setLostFor((c) => ({ deal, key: (c?.key ?? 0) + 1 }));

  const openTotal = visible.filter((d) => isOpenStage(d.stage)).reduce((sum, d) => sum + d.value, 0);
  const showOpen = focus !== "won" && focus !== "lost";
  const showClosed = focus === "all" || focus === "won" || focus === "lost";

  const openDeals = optimistic.filter((d) => isOpenStage(d.stage));
  const focusOptions = [
    { value: "all" as Focus, label: common.all, count: optimistic.length },
    { value: "open" as Focus, label: p.tiles.open, count: openDeals.length },
    { value: "won" as Focus, label: p.tiles.won, count: optimistic.filter((d) => d.stage === "won").length },
    { value: "lost" as Focus, label: p.tiles.lost, count: optimistic.filter((d) => d.stage === "lost").length },
    { value: "stale" as Focus, label: p.tiles.stale, count: openDeals.filter((d) => staleDays(d) !== null).length },
  ];

  const sum = (list: DealView[]) => list.reduce((total, d) => total + d.value, 0);
  const openValue = sum(openDeals);
  const weighted = openDeals.reduce((total, d) => total + (d.value * d.probability) / 100, 0);
  const won = optimistic.filter((d) => d.stage === "won");
  const lost = optimistic.filter((d) => d.stage === "lost");
  const decided = won.length + lost.length;
  const c = p.cards;
  const cards: (StatCardProps & { key: string })[] = [
    { key: "open", label: c.open, value: openValue, format: "currency", icon: <Briefcase />, tone: "primary", hint: c.openHint(openDeals.length) },
    { key: "weighted", label: c.weighted, value: weighted, format: "currency", icon: <Target />, tone: "violet", hint: c.weightedHint },
    { key: "won", label: c.won, value: sum(won), format: "currency", icon: <Trophy />, tone: "success", hint: c.wonHint(won.length) },
    { key: "winRate", label: c.winRate, value: decided ? (won.length / decided) * 100 : 0, format: "percent", icon: <Percent />, tone: "info", hint: c.winRateHint(won.length, decided) },
  ];

  return (
    <LayoutGroup>
      <div className="space-y-6">
        <PipelineHeader
          viewToggle={
            <SegmentedControl
              iconOnly
              value={view}
              onChange={setView}
              options={[
                { value: "board", label: p.views.board, icon: <Kanban /> },
                { value: "list", label: p.views.list, icon: <List /> },
              ]}
            />
          }
        />

        <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map(({ key, ...card }) => (
            <StaggerItem key={key}>
              <StatCard {...card} />
            </StaggerItem>
          ))}
        </Stagger>

        <Card className="overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
            <SegmentedControl options={focusOptions} value={focus} onChange={setFocus} className="shrink-0" />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <NativeSelect
                aria-label={p.allOwners}
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                options={[{ value: "", label: p.allOwners }, ...owners.map((o) => ({ value: o, label: o }))]}
                className="w-full sm:w-44"
              />
              <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={p.search} aria-label={p.search} className="w-full sm:w-60" />
            </div>
          </div>

          {view === "board" ? (
            <div className="space-y-5 p-4">
              {/* Open stages scroll sideways on narrow screens instead of wrapping. */}
              {showOpen && (
                <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
                  {OPEN_STAGES.map((stage) => {
                    const deals = visible.filter((d) => d.stage === stage);
                    const index = OPEN_STAGES.indexOf(stage);
                    const value = deals.reduce((sum, d) => sum + d.value, 0);
                    return (
                      <PipelineColumn
                        key={stage}
                        stage={stage}
                        deals={deals}
                        probability={data.probabilities[stage]}
                        share={openTotal ? (value / openTotal) * 100 : 0}
                        className="w-72 shrink-0 xl:w-auto xl:flex-1"
                      >
                        {deals.map((deal) => (
                          <DealCard
                            key={deal.id}
                            deal={deal}
                            staleDays={staleDays(deal)}
                            onOpen={() => openDeal(deal.id)}
                            onBack={index > 0 ? () => step(deal, -1) : undefined}
                            onAdvance={index < OPEN_STAGES.length - 1 ? () => step(deal, 1) : undefined}
                            onWon={stage === "negotiation" || stage === "proposal_sent" ? () => move(deal, "won") : undefined}
                            onLost={() => askLost(deal)}
                          />
                        ))}
                      </PipelineColumn>
                    );
                  })}
                </div>
              )}

              {showClosed && (
                <div className="space-y-3">
                  {focus === "all" && (
                    <div className="flex items-center gap-3">
                      <h2 className="text-sm font-semibold text-slate-700">{p.closed}</h2>
                      <span className="h-px flex-1 bg-slate-100" />
                      <p className="hidden text-xs text-slate-400 sm:block">{p.closedHint}</p>
                    </div>
                  )}
                  <div className={cn("grid gap-3", focus === "all" && "md:grid-cols-2")}>
                    {(["won", "lost"] as const)
                      .filter((stage) => focus === "all" || focus === stage)
                      .map((stage) => {
                        const deals = visible.filter((d) => d.stage === stage);
                        return (
                          <PipelineColumn key={stage} stage={stage} deals={deals} probability={data.probabilities[stage]}>
                            {deals.map((deal) => (
                              <ClosedDealRow key={deal.id} deal={deal} onOpen={() => openDeal(deal.id)} onReopen={() => move(deal, "negotiation")} />
                            ))}
                          </PipelineColumn>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <DealList deals={visible} onOpen={(deal) => openDeal(deal.id)} staleDays={staleDays} />
          )}
        </Card>
      </div>

      <DealDrawer deal={selected} details={selected ? data.details[selected.id] : null} onClose={() => openDeal(null)} />
      <LostDealModal
        key={lostFor?.key}
        deal={lostFor?.deal ?? null}
        onClose={() => setLostFor(null)}
        onConfirm={(deal, lost) => {
          setLostFor(null);
          move(deal, "lost", lost);
        }}
      />
    </LayoutGroup>
  );
}

function DealList({ deals, onOpen, staleDays }: { deals: DealView[]; onOpen: (deal: DealView) => void; staleDays: (deal: DealView) => number | null }) {
  const { t, fmt } = useSalesI18n();
  const c = t.pipeline.columns;
  // Open stages first (in pipeline order), then by value.
  const rows = [...deals].sort((a, b) => DEAL_STAGES.indexOf(a.stage) - DEAL_STAGES.indexOf(b.stage) || b.value - a.value);

  const columns: Column<DealView>[] = [
    {
      key: "deal",
      header: c.deal,
      cell: (d) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-900">{d.title}</p>
          <p className="truncate text-xs text-slate-500">{d.client}</p>
        </div>
      ),
    },
    { key: "stage", header: c.stage, cell: (d) => <DealStageBadge stage={d.stage} /> },
    { key: "value", header: c.value, cell: (d) => <bdi className="font-semibold tabular-nums text-slate-900">{fmt.money(d.value)}</bdi> },
    { key: "probability", header: c.probability, cell: (d) => (isOpenStage(d.stage) ? <span className="tabular-nums">{fmt.percent(d.probability, 0)}</span> : "—") },
    {
      key: "owner",
      header: c.owner,
      cell: (d) => (
        <span className="inline-flex items-center gap-2">
          <Avatar name={d.owner} size="sm" />
          <span className="text-sm">{d.owner}</span>
        </span>
      ),
    },
    { key: "expectedClose", header: c.expectedClose, cell: (d) => fmt.date(d.expectedClose) },
    {
      key: "lastActivity",
      header: c.lastActivity,
      cell: (d) => {
        const stale = staleDays(d);
        if (stale !== null) return <span className="text-xs font-medium text-amber-600">{t.pipeline.stale(stale)}</span>;
        return d.lastActivityAt ? <RelativeTime iso={d.lastActivityAt} className="text-xs text-slate-500" /> : "—";
      },
    },
  ];

  return <DataTable columns={columns} rows={rows} getRowKey={(d) => d.id} onRowClick={onOpen} empty={<EmptyState icon={<SearchX />} title={t.pipeline.noMatches} />} />;
}

