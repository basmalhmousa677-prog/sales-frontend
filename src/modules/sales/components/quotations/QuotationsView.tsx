"use client";

import { FileStack, Hourglass, Landmark, Percent, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Stagger, StaggerItem } from "@/shared/motion";
import { Avatar, Card, DataTable, EmptyState, PageHeader, SearchInput, SegmentedControl, StatCard, buttonStyles, type Column, type StatCardProps } from "@/shared/ui";
import { salesRoutes } from "../../config/routes";
import { QUOTATION_STATUSES } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { QuotationWithTotals } from "../../services";
import type { QuotationStatus } from "../../types";
import { QuotationStatusBadge } from "../shared/StatusBadges";

type Filter = "all" | QuotationStatus;

/** Same layout as the leads page: header, then one card with a status filter, search and the table. */
export function QuotationsView({ quotations }: { quotations: QuotationWithTotals[] }) {
  const { t, fmt, common } = useSalesI18n();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const q = t.quotations;

  const filterOptions = useMemo(
    () => [
      { value: "all" as Filter, label: common.all, count: quotations.length },
      ...QUOTATION_STATUSES.map((status) => ({
        value: status as Filter,
        label: t.status.quotation[status],
        count: quotations.filter((quotation) => quotation.status === status).length,
      })),
    ],
    [quotations, t, common],
  );

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return quotations.filter(
      (quotation) =>
        (filter === "all" || quotation.status === filter) &&
        (!term || quotation.id.toLowerCase().includes(term) || quotation.client.toLowerCase().includes(term)),
    );
  }, [quotations, filter, query]);

  const accepted = quotations.filter((quotation) => quotation.status === "accepted" || quotation.status === "invoiced").length;
  const decided = accepted + quotations.filter((quotation) => quotation.status === "rejected").length;
  const total = (list: QuotationWithTotals[]) => list.reduce((sum, quotation) => sum + quotation.totals.total, 0);
  const open = quotations.filter((quotation) => quotation.status === "draft" || quotation.status === "pending_approval" || quotation.status === "sent");
  const invoiced = quotations.filter((quotation) => quotation.status === "invoiced");

  const cards: (StatCardProps & { key: string })[] = [
    { key: "total", label: q.cards.total, value: total(quotations), format: "currency", icon: <FileStack />, tone: "primary", hint: q.cards.totalHint(quotations.length) },
    { key: "open", label: q.cards.open, value: total(open), format: "currency", icon: <Hourglass />, tone: "warning", hint: q.cards.openHint(open.length) },
    { key: "acceptance", label: q.cards.acceptance, value: decided ? (accepted / decided) * 100 : 0, format: "percent", icon: <Percent />, tone: "success", hint: q.acceptanceHint(accepted, decided) },
    { key: "invoiced", label: q.cards.invoiced, value: total(invoiced), format: "currency", icon: <Landmark />, tone: "violet", hint: q.cards.invoicedHint(invoiced.length) },
  ];

  const columns: Column<QuotationWithTotals>[] = [
    {
      key: "client",
      header: q.columns.client,
      cell: (quotation) => (
        <div className="flex items-center gap-3">
          <Avatar name={quotation.client} />
          <div className="min-w-0">
            <p className="font-medium text-slate-900">{quotation.client}</p>
            <p className="text-xs text-slate-500" dir="ltr">{quotation.id}</p>
          </div>
        </div>
      ),
    },
    { key: "date", header: q.columns.date, cell: (quotation) => <span className="text-slate-500">{fmt.date(quotation.date)}</span> },
    { key: "items", header: q.editor.items, cell: (quotation) => <span className="tabular-nums text-slate-600">{quotation.items.length}</span> },
    {
      key: "total",
      header: q.columns.total,
      cell: (quotation) => <bdi className="font-semibold tabular-nums text-slate-900">{fmt.money(quotation.totals.total)}</bdi>,
    },
    { key: "status", header: q.columns.status, cell: (quotation) => <QuotationStatusBadge status={quotation.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={q.title}
        description={q.description}
        actions={
          <Link href={salesRoutes.newQuotation} className={buttonStyles()}>
            <Plus />{q.new}
          </Link>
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
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center">
          <SegmentedControl scrollable options={filterOptions} value={filter} onChange={setFilter} className="md:flex-1" />
          <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder={q.search} aria-label={q.search} className="w-full shrink-0 md:w-72" />
        </div>
        <DataTable
          columns={columns}
          rows={visible}
          getRowKey={(quotation) => quotation.id}
          onRowClick={(quotation) => router.push(salesRoutes.quotation(quotation.id))}
          empty={<EmptyState title={q.empty} description={q.emptyDescription} />}
        />
      </Card>
    </div>
  );
}
