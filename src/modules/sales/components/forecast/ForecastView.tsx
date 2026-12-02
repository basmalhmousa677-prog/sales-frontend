"use client";

import { Briefcase, FlaskConical, Target, TrendingUp } from "lucide-react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Stagger, StaggerItem } from "@/shared/motion";
import { cn } from "@/shared/lib/cn";
import { Badge, Card, CardContent, CardHeader, PageHeader, ProgressBar, StatCard, chartColors } from "@/shared/ui";
import { useSalesI18n } from "../../i18n/client";
import type { ForecastResult } from "../../types";

type ChartRow = { label: string; actual?: number; forecast?: number; range?: [number, number] };

export function ForecastView({ forecast }: { forecast: ForecastResult }) {
  const { t, fmt, dir } = useSalesI18n();
  const f = t.forecast;
  const future = forecast.series.filter((point) => point.actual === undefined);
  const next = future[0];
  const weightedTotal = Object.values(forecast.weightedPipeline).reduce((sum, v) => sum + v, 0);
  const worstMape = Math.max(...forecast.candidates.map((c) => (Number.isFinite(c.mape) ? c.mape : 0)), 1);

  const rows: ChartRow[] = forecast.series.map((point) => ({
    label: fmt.month(point.month),
    actual: point.actual,
    forecast: point.forecast,
    range: point.low !== undefined && point.high !== undefined ? [point.low, point.high] : undefined,
  }));

  return (
    <div className="space-y-6">
      <PageHeader title={f.title} description={f.description} />

      <Stagger className="grid gap-4 md:grid-cols-3">
        <StaggerItem>
          <StatCard label={f.nextMonth} value={next?.forecast ?? 0} format="currency" icon={<TrendingUp />} tone="primary"
            hint={next && <bdi>{fmt.month(next.month, "long")}: {fmt.money(next.low ?? 0)} – {fmt.money(next.high ?? 0)}</bdi>} />
        </StaggerItem>
        <StaggerItem>
          <StatCard label={f.mape} value={forecast.mape} format="percent" icon={<Target />} tone="success" hint={f.mapeHint(forecast.holdoutMonths)} />
        </StaggerItem>
        <StaggerItem>
          <StatCard label={f.weighted} value={weightedTotal} format="currency" icon={<Briefcase />} tone="violet" hint={f.weightedHint} />
        </StaggerItem>
      </Stagger>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={f.chartTitle}
            description={f.method}
            action={
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <LegendDot color={chartColors.primary} label={f.actual} />
                <LegendDot color={chartColors.forecast} label={f.forecast} dashed />
                <span className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm" style={{ backgroundColor: chartColors.band }} />{f.range}</span>
              </div>
            }
          />
          <CardContent className="pt-2">
            <div className="h-80 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={rows} margin={{ top: 16, right: 4, left: 4, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={chartColors.grid} strokeDasharray="4 4" />
                  <XAxis dataKey="label" reversed={dir === "rtl"} axisLine={false} tickLine={false} tick={{ fill: chartColors.axis, fontSize: 11 }} dy={8} interval="preserveStartEnd" />
                  <YAxis orientation={dir === "rtl" ? "right" : "left"} axisLine={false} tickLine={false} width={64} tick={{ fill: chartColors.axis, fontSize: 11 }} tickFormatter={(v: number) => fmt.compactMoney(v)} />
                  <Tooltip
                    cursor={{ stroke: chartColors.primarySoft, strokeDasharray: "4 4" }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload as ChartRow;
                      return (
                        <div dir={dir} className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-sm shadow-lg">
                          <p className="mb-1 font-semibold text-slate-900">{label}</p>
                          {row.actual !== undefined && <p className="text-slate-600">{f.actual}: <bdi className="font-semibold text-slate-900">{fmt.money(row.actual)}</bdi></p>}
                          {row.forecast !== undefined && row.actual === undefined && <p className="text-slate-600">{f.forecast}: <bdi className="font-semibold text-slate-900">{fmt.money(row.forecast)}</bdi></p>}
                          {row.range && row.actual === undefined && <p className="text-xs text-slate-500">{f.range}: <bdi>{fmt.money(row.range[0])} – {fmt.money(row.range[1])}</bdi></p>}
                        </div>
                      );
                    }}
                  />
                  <Area dataKey="range" stroke="none" fill={chartColors.band} isAnimationActive animationDuration={1200} />
                  <Line dataKey="actual" stroke={chartColors.primary} strokeWidth={2.5} dot={false} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }} animationDuration={1200} />
                  <Line dataKey="forecast" stroke={chartColors.forecast} strokeWidth={2.5} strokeDasharray="6 5" dot={{ r: 3 }} animationDuration={1200} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader title={<span className="inline-flex items-center gap-2"><FlaskConical className="size-4 text-primary-500" />{f.models}</span>} description={f.modelsHint} />
          <CardContent className="space-y-4">
            {forecast.candidates.map((candidate, index) => {
              const selected = candidate.model === forecast.model;
              return (
                <div key={candidate.model} className={cn("space-y-2 rounded-xl p-3", selected ? "bg-emerald-50 ring-1 ring-emerald-200" : "bg-slate-50")}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800">{f.modelNames[candidate.model]}</span>
                    <span className="flex items-center gap-2">
                      {selected && <Badge tone="success">{f.selected}</Badge>}
                      <bdi className="font-semibold tabular-nums">{Number.isFinite(candidate.mape) ? fmt.percent(candidate.mape) : "—"}</bdi>
                    </span>
                  </div>
                  <ProgressBar value={Number.isFinite(candidate.mape) ? (candidate.mape / worstMape) * 100 : 100} tone={selected ? "success" : "neutral"} delay={0.2 + index * 0.1} label={f.modelNames[candidate.model]} />
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader title={f.table} className="pb-4" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/60 text-xs font-semibold text-slate-500">
                {(["month", "forecast", "low", "high", "pipeline"] as const).map((key) => (
                  <th key={key} className="px-5 py-3 text-start">{f.columns[key]}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {future.map((point) => (
                <tr key={point.month}>
                  <td className="px-5 py-3 font-medium text-slate-900">{fmt.month(point.month, "long")}</td>
                  <td className="px-5 py-3 font-semibold tabular-nums text-primary-700"><bdi>{fmt.money(point.forecast ?? 0)}</bdi></td>
                  <td className="px-5 py-3 tabular-nums text-slate-600"><bdi>{fmt.money(point.low ?? 0)}</bdi></td>
                  <td className="px-5 py-3 tabular-nums text-slate-600"><bdi>{fmt.money(point.high ?? 0)}</bdi></td>
                  <td className="px-5 py-3 tabular-nums text-slate-600"><bdi>{fmt.money(forecast.weightedPipeline[point.month] ?? 0)}</bdi></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function LegendDot({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("w-4", dashed ? "border-t-2 border-dashed" : "h-0.5 rounded-full")} style={dashed ? { borderColor: color } : { backgroundColor: color }} />
      {label}
    </span>
  );
}
