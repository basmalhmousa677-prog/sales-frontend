"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, chartColors } from "@/shared/ui";
import { useSalesI18n } from "../../i18n/client";
import type { RevenuePoint } from "../../types";

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  const { t, fmt, dir } = useSalesI18n();
  const total = data.reduce((sum, point) => sum + point.revenue, 0);
  const rows = data.map((point) => ({ ...point, label: fmt.month(point.month) }));
  const d = t.dashboard;

  return (
    <Card className="h-full">
      <CardHeader
        title={d.revenueVsTarget}
        description={<>{d.totalLastMonths(data.length)} <bdi className="font-semibold text-slate-900">{fmt.money(total)}</bdi></>}
        action={
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded-full" style={{ backgroundColor: chartColors.primary }} />{d.revenue}</span>
            <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed" style={{ borderColor: chartColors.muted }} />{d.target}</span>
          </div>
        }
      />
      <CardContent className="pt-2">
        <div className="h-72 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 16, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={chartColors.primary} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={chartColors.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={chartColors.grid} strokeDasharray="4 4" />
              {/* In Arabic the months read right → left. */}
              <XAxis dataKey="label" reversed={dir === "rtl"} axisLine={false} tickLine={false} tick={{ fill: chartColors.axis, fontSize: 12 }} dy={8} />
              <YAxis orientation={dir === "rtl" ? "right" : "left"} axisLine={false} tickLine={false} width={64} tick={{ fill: chartColors.axis, fontSize: 12 }} tickFormatter={(v: number) => fmt.compactMoney(v)} />
              <Tooltip
                cursor={{ stroke: chartColors.primarySoft, strokeDasharray: "4 4" }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div dir={dir} className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-sm shadow-lg">
                      <p className="mb-1 font-semibold text-slate-900">{label}</p>
                      {payload.map((item) => (
                        <p key={String(item.dataKey)} className="flex items-center gap-2 text-slate-600">
                          <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
                          {item.name}: <bdi className="font-semibold tabular-nums text-slate-900">{fmt.money(Number(item.value ?? 0))}</bdi>
                        </p>
                      ))}
                    </div>
                  ) : null
                }
              />
              <Area type="monotone" dataKey="target" name={d.target} stroke={chartColors.muted} strokeWidth={2} strokeDasharray="6 6" fill="none" animationDuration={1200} />
              <Area type="monotone" dataKey="revenue" name={d.revenue} stroke={chartColors.primary} strokeWidth={2.5} fill="url(#revenueFill)" activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} animationDuration={1200} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
