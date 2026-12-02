/**
 * Read side of the sales module. Server Components call these only.
 * REPLACE: swap each body for a call to the FastAPI backend; keep the return types.
 */
import { getCurrentCompany } from "@/shared/tenant/server";
import { getDb } from "../data/db";
import { buildForecast } from "../lib/forecast";
import { computeTotals } from "../lib/quotation-math";
import { DEAL_STAGES, isOpenStage } from "../config/status";
import { closedInMonth, findStaleDeals, followUpsOfDeal, withProbability } from "../lib/pipeline";
import type { AgentId, LostReason, Quotation, QuotationTotals } from "../types";
import type { SalesDb } from "../data/db";

export type QuotationWithTotals = Quotation & { totals: QuotationTotals };

async function context() {
  const company = await getCurrentCompany();
  return { company, db: getDb(company.id) };
}

const withTotals = (q: Quotation): QuotationWithTotals => ({ ...q, totals: computeTotals(q.items, q.discountPct, q.taxRate) });
const byDateDesc = <T,>(pick: (item: T) => string) => (a: T, b: T) => pick(b).localeCompare(pick(a));

export async function getCompany() {
  return (await context()).company;
}

export async function getLeads() {
  const { db } = await context();
  // Same-day leads: newest id first, so a new lead is on page 1.
  return [...db.leads].sort(byDateDesc((lead) => `${lead.createdAt}${lead.id}`));
}

const dealViews = (db: SalesDb) => db.deals.map((deal) => withProbability(deal, db.settings.stageProbabilities));

export async function getDeals() {
  return dealViews((await context()).db);
}

/** Everything the deal drawer needs, keyed by deal id. */
export async function getPipelineData() {
  const { db } = await context();
  const deals = dealViews(db);
  const details = Object.fromEntries(
    deals.map((deal) => [
      deal.id,
      {
        activities: db.activities.filter((a) => a.dealId === deal.id).sort((a, b) => b.at.localeCompare(a.at)),
        followUps: followUpsOfDeal(deal, db.followUps, db.quotations).sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
        quotations: db.quotations.filter((q) => q.dealId === deal.id).map(withTotals),
        customer: db.customers.find((c) => c.id === deal.customerId) ?? null,
        lead: db.leads.find((l) => l.id === deal.leadId) ?? null,
      },
    ]),
  );
  // `now` is read on the server so "days since last activity" matches on server and client.
  return { deals, details, probabilities: db.settings.stageProbabilities, staleAfterDays: db.settings.staleAfterDays, now: Date.now() };
}

export type PipelineData = Awaited<ReturnType<typeof getPipelineData>>;
export type DealDetails = PipelineData["details"][string];

export async function getSettings() {
  const { db } = await context();
  return { settings: db.settings, priceList: db.priceList };
}

export async function getPriceList() {
  return (await context()).db.priceList.filter((p) => p.active);
}

export async function getCustomers() {
  const { db } = await context();
  return [...db.customers]
    .sort(byDateDesc((c) => c.createdAt))
    .map((customer) => {
      const deals = db.deals.filter((d) => d.customerId === customer.id);
      return {
        ...customer,
        fromDeal: db.deals.find((d) => d.id === customer.fromDealId) ?? null,
        wonValue: deals.filter((d) => d.stage === "won").reduce((sum, d) => sum + d.value, 0),
        openDeals: deals.filter((d) => isOpenStage(d.stage)).length,
        invoices: db.quotations.filter((q) => q.invoiceRef && deals.some((d) => d.id === q.dealId)).map((q) => q.invoiceRef!),
      };
    });
}

export type CustomerRow = Awaited<ReturnType<typeof getCustomers>>[number];

/** Follow-up agent's findings (computed by rules from the pipeline). */
export async function getStaleDeals() {
  const { db } = await context();
  const pendingDraftDealIds = new Set(
    db.approvals.filter((a) => a.kind === "message.send" && a.status === "pending" && a.target.kind === "deal").map((a) => a.target.id),
  );
  return findStaleDeals({
    deals: dealViews(db),
    followUps: db.followUps,
    quotations: db.quotations,
    staleAfterDays: db.settings.staleAfterDays,
    now: Date.now(),
    pendingDraftDealIds,
  });
}

export async function getQuotations() {
  const { db } = await context();
  return db.quotations.map(withTotals).sort(byDateDesc((q) => `${q.date}${q.id}`));
}

export async function getQuotation(id: string) {
  const { db, company } = await context();
  const quotation = db.quotations.find((q) => q.id === id);
  return quotation ? { quotation: withTotals(quotation), company } : null;
}

/** Request time, read on the server so server and client render the same grouping. */
export async function getRequestTime() {
  return Date.now();
}

export async function getFollowUps() {
  const { db } = await context();
  return [...db.followUps].sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

export async function getApprovals() {
  const { db } = await context();
  return [...db.approvals].sort(byDateDesc((a) => a.createdAt));
}

export async function getAuditLog() {
  const { db } = await context();
  return [...db.audit].sort(byDateDesc((entry) => entry.at));
}

/** Agent profiles with this month's usage, computed from the audit log. */
export async function getAgents() {
  const { db } = await context();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const thisMonth = db.audit.filter((entry) => new Date(entry.at) >= monthStart);
  return db.agents.map((agent) => {
    const runs = thisMonth.filter((entry) => entry.actor.type === "agent" && entry.actor.agent === agent.id);
    return { ...agent, tasks: runs.length, costUsd: runs.reduce((sum, entry) => sum + (entry.costUsd ?? 0), 0) };
  });
}

export async function getForecast() {
  const { db } = await context();
  return buildForecast(db.revenue, dealViews(db));
}

/** Small counts for sidebar badges. */
/** Sidebar badges + the notifications menu: what needs attention on every page. */
export async function getNavCounts() {
  const { db, company } = await context();
  const now = Date.now();
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);
  const open = db.followUps.filter((f) => !f.done);
  const forecast = company.features.includes("sales.forecast") ? buildForecast(db.revenue, dealViews(db)) : null;
  const next = forecast?.series.find((point) => point.actual === undefined);
  return {
    pendingApprovals: db.approvals.filter((a) => a.status === "pending").length,
    overdueFollowUps: open.filter((f) => new Date(f.dueAt).getTime() < now).length,
    todayFollowUps: open.filter((f) => {
      const due = new Date(f.dueAt).getTime();
      return due >= now && due <= endOfDay.getTime();
    }).length,
    nextForecast: next ? { month: next.month, value: next.forecast ?? 0 } : null,
  };
}

export type NavCounts = Awaited<ReturnType<typeof getNavCounts>>;

export async function getDashboardData() {
  const { db } = await context();
  const series = db.revenue.slice(-6);
  const current = series[series.length - 1];
  const previous = series[series.length - 2];
  const percentChange = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0);

  const now = Date.now();
  const deals = dealViews(db);
  const openDeals = deals.filter((deal) => isOpenStage(deal.stage));
  const pipelineValue = openDeals.reduce((sum, deal) => sum + deal.value, 0);
  const weightedValue = openDeals.reduce((sum, deal) => sum + (deal.value * deal.probability) / 100, 0);
  const wonThisMonth = closedInMonth(db.deals, "won", now);
  const lostThisMonth = closedInMonth(db.deals, "lost", now);
  const wonAll = db.deals.filter((deal) => deal.stage === "won").length;
  const lostAll = db.deals.filter((deal) => deal.stage === "lost").length;
  const winRate = wonAll + lostAll ? (wonAll / (wonAll + lostAll)) * 100 : 0;
  const lostReasons: Partial<Record<LostReason, number>> = {};
  for (const deal of lostThisMonth) if (deal.lostReason) lostReasons[deal.lostReason] = (lostReasons[deal.lostReason] ?? 0) + 1;
  const topLostReason = (Object.entries(lostReasons) as [LostReason, number][]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const activeLeads = db.leads.filter((lead) => lead.status !== "lost").length;
  const hotLeads = db.leads.filter((lead) => lead.score?.grade === "hot" && lead.status !== "lost").length;

  const openFollowUps = db.followUps.filter((f) => !f.done);

  const dayOfMonth = new Date().getDate();
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();

  return {
    kpis: {
      revenue: current.revenue,
      revenueDelta: percentChange(current.revenue, previous.revenue),
      pipelineValue,
      weightedValue,
      openDeals: openDeals.length,
      activeLeads,
      hotLeads,
      winRate,
      won: { count: wonThisMonth.length, value: wonThisMonth.reduce((sum, d) => sum + d.value, 0) },
      lost: { count: lostThisMonth.length, value: lostThisMonth.reduce((sum, d) => sum + d.value, 0), topReason: topLostReason },
      overdueFollowUps: openFollowUps.filter((f) => new Date(f.dueAt).getTime() < now).length,
    },
    revenueSeries: series,
    target: { achieved: current.revenue, goal: current.target, daysLeft: daysInMonth - dayOfMonth },
    stages: DEAL_STAGES.map((stage) => {
      // Won/lost show this month only; open stages show everything in them.
      const inStage = stage === "won" ? wonThisMonth : stage === "lost" ? lostThisMonth : db.deals.filter((deal) => deal.stage === stage);
      return { stage, count: inStage.length, value: inStage.reduce((sum, deal) => sum + deal.value, 0), probability: db.settings.stageProbabilities[stage] };
    }),
    recentQuotations: db.quotations.map(withTotals).sort(byDateDesc((q) => `${q.date}${q.id}`)).slice(0, 5),
    activity: [...db.audit].sort(byDateDesc((entry) => entry.at)).slice(0, 6),
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
export type AgentWithUsage = Awaited<ReturnType<typeof getAgents>>[number];
export type AgentUsageMap = Record<AgentId, AgentWithUsage>;
