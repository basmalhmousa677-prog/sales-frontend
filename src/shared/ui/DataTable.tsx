"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { DEFAULT_PAGE_SIZE, Pagination, usePagination } from "./Pagination";

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
};

type DataTableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string | number;
  /** Shown when `rows` is empty (pass a translated <EmptyState />). */
  empty: ReactNode;
  className?: string;
  onRowClick?: (row: T) => void;
  /** Rows per page (default 10). Pass `0` to show every row. */
  pageSize?: number;
};

/** Config-driven table: describe columns once, reuse for any entity. */
export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  empty,
  className,
  onRowClick,
  pageSize = DEFAULT_PAGE_SIZE,
}: DataTableProps<T>) {
  const pagination = usePagination(rows, pageSize || Math.max(1, rows.length));

  if (rows.length === 0) {
    return <>{empty}</>;
  }

  return (
    // `relative` keeps absolutely positioned children (e.g. sr-only headers) inside the scroller.
    <div className={className}>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[640px] text-start text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/60">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "px-5 py-3 text-start text-xs font-semibold uppercase tracking-wide text-slate-500",
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pagination.pageRows.map((row) => (
              <tr
                key={getRowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  "transition-colors hover:bg-slate-50/70",
                  onRowClick && "cursor-pointer",
                )}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      "px-5 py-3.5 text-slate-700",
                      column.className,
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination {...pagination} onChange={pagination.setPage} />
    </div>
  );
}
