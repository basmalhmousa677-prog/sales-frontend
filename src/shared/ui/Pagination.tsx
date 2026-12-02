"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/shared/i18n/client";
import { cn } from "@/shared/lib/cn";
import { Button } from "./Button";

export const DEFAULT_PAGE_SIZE = 10;

/**
 * Client-side paging over an already-filtered list.
 * If the list shrinks (a filter or search), the page is clamped so it never shows empty.
 */
export function usePagination<T>(rows: T[], pageSize = DEFAULT_PAGE_SIZE) {
  const [requested, setPage] = useState(1);
  // A filter or search that changes the count starts again from page 1
  // (adjusting state during render, so there's no flash of the old page).
  const [lastTotal, setLastTotal] = useState(rows.length);
  if (lastTotal !== rows.length) {
    setLastTotal(rows.length);
    setPage(1);
  }
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(requested, pageCount);
  const start = (page - 1) * pageSize;
  return { page, pageCount, pageSize, total: rows.length, setPage, pageRows: rows.slice(start, start + pageSize) };
}

type PaginationProps = { page: number; pageCount: number; pageSize: number; total: number; onChange: (page: number) => void; className?: string };

/** Page controls. Arrows point with the reading direction (flipped in LTR). Hidden for a single page. */
export function Pagination({ page, pageCount, pageSize, total, onChange, className }: PaginationProps) {
  const { common } = useI18n();
  if (pageCount <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <nav className={cn("flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3", className)} aria-label={common.page(page)} data-testid="pagination">
      <p className="text-xs tabular-nums text-slate-500">{common.showing(from, to, total)}</p>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label={common.previousPage}>
          <ChevronRight className="ltr:rotate-180" />
        </Button>
        {pages(page, pageCount).map((item, index) =>
          item === "…" ? (
            <span key={`gap-${index}`} className="px-1 text-sm text-slate-400">…</span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onChange(item)}
              aria-label={common.page(item)}
              aria-current={item === page ? "page" : undefined}
              className={cn(
                "size-8 rounded-lg text-sm font-medium tabular-nums transition-colors",
                item === page ? "bg-primary-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              {item}
            </button>
          ),
        )}
        <Button variant="ghost" size="icon" onClick={() => onChange(page + 1)} disabled={page === pageCount} aria-label={common.nextPage}>
          <ChevronLeft className="ltr:rotate-180" />
        </Button>
      </div>
    </nav>
  );
}

/** 1 … 4 5 6 … 12 */
function pages(page: number, count: number): (number | "…")[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const set = new Set([1, count, page - 1, page, page + 1].filter((n) => n >= 1 && n <= count));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}
