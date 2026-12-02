"use client";

import { Building2, Flame, Gauge, Handshake, Pencil, Plus, Sparkles, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Stagger, StaggerItem } from "@/shared/motion";
import { Avatar, Button, Card, DataTable, EmptyState, PageHeader, SearchInput, SegmentedControl, StatCard, type Column, type StatCardProps } from "@/shared/ui";
import { useSalesI18n } from "../../i18n/client";
import type { FollowUp, Lead, LeadStatus, Ref } from "../../types";
import { FollowUpFormModal } from "../follow-ups/FollowUpFormModal";
import { IntakeModal } from "../intake";
import { channelIcon } from "../shared/icons";
import { LeadStatusBadge, ScoreBadge } from "../shared/StatusBadges";
import { LeadDrawer } from "./LeadDrawer";
import { LeadFormModal } from "./LeadFormModal";

type Filter = "all" | LeadStatus;
const STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "lost"];

export function LeadsView({ leads, followUps, canIntake = false }: { leads: Lead[]; followUps: FollowUp[]; canIntake?: boolean }) {
  const { t, fmt, common } = useSalesI18n();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setFormState] = useState<{ open: boolean; lead?: Lead; key: number }>({ open: false, key: 0 });
  // A new key per opening resets the form fields.
  const setForm = (next: { open: boolean; lead?: Lead }) =>
    setFormState((current) => ({ ...next, lead: next.open ? next.lead : current.lead, key: next.open ? current.key + 1 : current.key }));
  const [followUpFor, setFollowUpFor] = useState<Lead | null>(null);
  const [intake, setIntake] = useState({ open: false, key: 0 });

  // Always read the selected lead from fresh props so the drawer updates after actions.
  const selected = leads.find((lead) => lead.id === selectedId) ?? null;

  const filterOptions = useMemo(
    () => [
      { value: "all" as Filter, label: common.all, count: leads.length },
      ...STATUSES.map((status) => ({ value: status as Filter, label: t.status.lead[status], count: leads.filter((l) => l.status === status).length })),
    ],
    [leads, t, common],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter(
      (lead) =>
        (filter === "all" || lead.status === filter) &&
        (!q || [lead.name, lead.company, lead.phone, lead.email].some((field) => field.toLowerCase().includes(q))),
    );
  }, [leads, filter, query]);

  const columns: Column<Lead>[] = [
    {
      key: "name",
      header: t.leads.columns.name,
      cell: (lead) => (
        <div className="flex items-center gap-3">
          <Avatar name={lead.name} />
          <div className="min-w-0">
            <p className="font-medium text-slate-900">{lead.name}</p>
            <p className="truncate text-xs text-slate-500" dir="ltr">{lead.email || lead.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: "company",
      header: t.leads.columns.company,
      cell: (lead) => (
        <span className="inline-flex items-center gap-1.5"><Building2 className="size-4 text-slate-400" />{lead.company}</span>
      ),
    },
    {
      key: "channel",
      header: t.leads.columns.channel,
      cell: (lead) => {
        const Icon = channelIcon[lead.channel];
        return <span className="inline-flex items-center gap-1.5 text-slate-600"><Icon className="size-4 text-slate-400" />{t.status.channel[lead.channel]}</span>;
      },
    },
    { key: "score", header: t.leads.columns.score, cell: (lead) => <ScoreBadge score={lead.score} /> },
    { key: "status", header: t.leads.columns.status, cell: (lead) => <LeadStatusBadge status={lead.status} /> },
    { key: "createdAt", header: t.leads.columns.createdAt, cell: (lead) => <span className="text-slate-500">{fmt.date(lead.createdAt)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">{common.actions}</span>,
      className: "w-12",
      cell: (lead) => (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${t.leads.editLead}: ${lead.name}`}
          onClick={(event) => {
            event.stopPropagation();
            setForm({ open: true, lead });
          }}
        >
          <Pencil />
        </Button>
      ),
    },
  ];

  const scored = leads.filter((lead) => lead.score);
  const converted = leads.filter((lead) => lead.dealId).length;
  const cards: (StatCardProps & { key: string })[] = [
    { key: "total", label: t.leads.cards.total, value: leads.length, icon: <Users />, tone: "primary", hint: t.leads.cards.totalHint(leads.filter((l) => l.status === "new").length) },
    { key: "hot", label: t.leads.cards.hot, value: leads.filter((l) => l.score?.grade === "hot").length, icon: <Flame />, tone: "danger", hint: t.leads.cards.hotHint },
    { key: "converted", label: t.leads.cards.converted, value: leads.length ? (converted / leads.length) * 100 : 0, format: "percent", icon: <Handshake />, tone: "success", hint: t.leads.cards.convertedHint(converted) },
    {
      key: "score",
      label: t.leads.cards.score,
      value: scored.length ? Math.round(scored.reduce((sum, l) => sum + (l.score?.value ?? 0), 0) / scored.length) : 0,
      icon: <Gauge />,
      tone: "violet",
      hint: t.leads.cards.scoreHint(scored.length),
    },
  ];

  const relatedOptions: Ref[] = leads.map((lead) => ({ kind: "lead", id: lead.id, label: lead.name }));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.leads.title}
        description={t.leads.description(leads.length)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canIntake && (
              <Button variant="secondary" onClick={() => setIntake((s) => ({ open: true, key: s.key + 1 }))}>
                <Sparkles className="text-violet-500" />{t.intake.title}
              </Button>
            )}
            <Button onClick={() => setForm({ open: true })}><Plus />{t.leads.newLead}</Button>
          </div>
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
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} />
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.leads.search} className="w-full lg:w-72" />
        </div>
        <DataTable
          columns={columns}
          rows={visible}
          getRowKey={(lead) => lead.id}
          onRowClick={(lead) => setSelectedId(lead.id)}
          empty={<EmptyState title={t.leads.empty} description={t.leads.emptyDescription} />}
        />
      </Card>

      <LeadDrawer
        lead={selected}
        followUps={followUps}
        onClose={() => setSelectedId(null)}
        onEdit={(lead) => setForm({ open: true, lead })}
        onAddFollowUp={(lead) => setFollowUpFor(lead)}
      />

      {canIntake && (
        <IntakeModal
          key={`intake-${intake.key}`}
          open={intake.open}
          onClose={() => setIntake((s) => ({ ...s, open: false }))}
          onCreated={(id) => {
            setIntake((s) => ({ ...s, open: false }));
            setFilter("all");
            setQuery("");
            setSelectedId(id);
          }}
        />
      )}

      <LeadFormModal key={form.key} open={form.open} lead={form.lead} onClose={() => setForm({ open: false })} />

      <FollowUpFormModal
        key={followUpFor?.id ?? "none"}
        open={Boolean(followUpFor)}
        onClose={() => setFollowUpFor(null)}
        relatedOptions={relatedOptions}
        defaultRelated={followUpFor ? { kind: "lead", id: followUpFor.id, label: followUpFor.name } : undefined}
      />
    </div>
  );
}
