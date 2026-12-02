"use client";

import { useI18n } from "@/shared/i18n/client";

/**
 * "3 hours ago" style time. Server and browser render it a moment apart, so the text
 * can legitimately differ at a boundary ("now" vs "1 minute ago") — that's expected,
 * hence suppressHydrationWarning. Hover shows the exact date & time.
 */
export function RelativeTime({ iso, className }: { iso: string; className?: string }) {
  const { fmt } = useI18n();
  return (
    <time dateTime={iso} title={fmt.dateTime(iso)} className={className} suppressHydrationWarning>
      {fmt.relative(iso)}
    </time>
  );
}
