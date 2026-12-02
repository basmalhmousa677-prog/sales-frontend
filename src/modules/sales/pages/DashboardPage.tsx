import { FadeIn } from "@/shared/motion";
import {
  ActivityFeed,
  DashboardHeader,
  KpiGrid,
  PipelineSummary,
  RecentQuotations,
  RevenueChart,
  TargetProgress,
} from "../components/dashboard";
import { getDashboardData } from "../services";

export async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <div className="space-y-6">
      <FadeIn>
        <DashboardHeader />
      </FadeIn>

      <KpiGrid kpis={data.kpis} />

      <div className="grid gap-6 xl:grid-cols-3">
        <FadeIn className="xl:col-span-2" delay={0.2}>
          <RevenueChart data={data.revenueSeries} />
        </FadeIn>
        <FadeIn delay={0.28}>
          <TargetProgress {...data.target} />
        </FadeIn>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <FadeIn delay={0.34}>
          <PipelineSummary stages={data.stages} />
        </FadeIn>
        <FadeIn delay={0.4}>
          <RecentQuotations quotations={data.recentQuotations} />
        </FadeIn>
        <FadeIn delay={0.46} className="lg:col-span-2 xl:col-span-1">
          <ActivityFeed entries={data.activity} />
        </FadeIn>
      </div>
    </div>
  );
}
