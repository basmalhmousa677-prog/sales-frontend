import { isOpenStage } from "../config/status";
import type { Deal, DealView, FollowUp, Quotation, StageProbabilities, StaleDeal } from "../types";

/**
 * Pure pipeline rules (no model). Probability always comes from the company's
 * stage table, so changing a stage's probability changes every deal in it.
 */
export function withProbability(deal: Deal, probabilities: StageProbabilities): DealView {
  return { ...deal, probability: probabilities[deal.stage] };
}

const DAY = 86_400_000;

/** Every follow-up that belongs to a deal: on the deal itself, its lead or its quotations. */
export function followUpsOfDeal(deal: Deal, followUps: FollowUp[], quotations: Quotation[]) {
  const quotationIds = new Set(quotations.filter((q) => q.dealId === deal.id).map((q) => q.id));
  return followUps.filter(
    (f) =>
      (f.related?.kind === "deal" && f.related.id === deal.id) ||
      (f.related?.kind === "lead" && deal.leadId && f.related.id === deal.leadId) ||
      (f.related?.kind === "quotation" && quotationIds.has(f.related.id)),
  );
}

/**
 * Follow-up agent, detection part ("يجد الفرص التي فات موعد متابعتها أو لم يُسجَّل عليها نشاط").
 * An overdue follow-up wins over "no activity" because it is the more specific reason.
 */
export function findStaleDeals(input: {
  deals: DealView[];
  followUps: FollowUp[];
  quotations: Quotation[];
  staleAfterDays: number;
  now: number;
  pendingDraftDealIds: Set<string>;
}): StaleDeal[] {
  const { deals, followUps, quotations, staleAfterDays, now, pendingDraftDealIds } = input;
  const result: StaleDeal[] = [];
  for (const deal of deals) {
    if (!isOpenStage(deal.stage)) continue;
    const overdue = followUpsOfDeal(deal, followUps, quotations)
      .filter((f) => !f.done && new Date(f.dueAt).getTime() < now)
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt))[0];
    const hasPendingDraft = pendingDraftDealIds.has(deal.id);
    if (overdue) {
      result.push({ deal, reason: "overdueFollowUp", days: Math.max(1, Math.floor((now - new Date(overdue.dueAt).getTime()) / DAY)), hasPendingDraft });
      continue;
    }
    const last = deal.lastActivityAt ? new Date(deal.lastActivityAt).getTime() : 0;
    const days = Math.floor((now - last) / DAY);
    if (days >= staleAfterDays) result.push({ deal, reason: "noActivity", days, hasPendingDraft });
  }
  return result.sort((a, b) => b.days - a.days);
}

/** Start and end (exclusive) of the month containing `now`, as epoch ms. */
export function monthRange(now: number) {
  const date = new Date(now);
  const start = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime();
  return { start, end };
}

export function closedInMonth(deals: Deal[], stage: "won" | "lost", now: number) {
  const { start, end } = monthRange(now);
  return deals.filter((d) => {
    if (d.stage !== stage || !d.closedAt) return false;
    const t = new Date(d.closedAt).getTime();
    return t >= start && t < end;
  });
}
