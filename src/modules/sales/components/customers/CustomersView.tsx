"use client";

import { Building2, Info } from "lucide-react";
import Link from "next/link";
import { Avatar, Badge, Card, DataTable, EmptyState, PageHeader, type Column } from "@/shared/ui";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import type { CustomerRow } from "../../services";

export function CustomersView({ customers }: { customers: CustomerRow[] }) {
  const { t, fmt } = useSalesI18n();
  const c = t.customers;

  const columns: Column<CustomerRow>[] = [
    {
      key: "name",
      header: c.columns.name,
      cell: (row) => (
        <div className="flex items-center gap-3">
          <Avatar name={row.name} />
          <div>
            <p className="font-medium text-slate-900">{row.name}</p>
            <p className="text-xs text-slate-400" dir="ltr">{row.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: "fromDeal",
      header: c.columns.fromDeal,
      cell: (row) =>
        row.fromDeal ? (
          <Link href={salesRoutes.deal(row.fromDeal.id)} className="text-primary-600 hover:underline">{row.fromDeal.title}</Link>
        ) : (
          "—"
        ),
    },
    { key: "wonValue", header: c.columns.wonValue, cell: (row) => <bdi className="font-semibold tabular-nums">{fmt.money(row.wonValue)}</bdi> },
    { key: "openDeals", header: c.columns.openDeals, cell: (row) => <span className="tabular-nums">{row.openDeals}</span> },
    {
      key: "invoices",
      header: c.columns.invoices,
      cell: (row) => (row.invoices.length ? <div className="flex flex-wrap gap-1">{row.invoices.map((ref) => <Badge key={ref} tone="violet">{ref}</Badge>)}</div> : "—"),
    },
    { key: "createdAt", header: c.columns.createdAt, cell: (row) => fmt.date(row.createdAt) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={c.title} description={c.description} />
      <p className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/60 px-4 py-2.5 text-sm text-sky-900">
        <Info className="size-4 shrink-0" />{c.note}
      </p>
      <Card>
        <DataTable
          columns={columns}
          rows={customers}
          getRowKey={(row) => row.id}
          empty={<EmptyState icon={<Building2 />} title={c.empty} description={c.emptyDescription} />}
        />
      </Card>
    </div>
  );
}
