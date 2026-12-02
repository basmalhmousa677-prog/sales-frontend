import type { PolicyReasonCode, QuotationTotals, Reason, Risk } from "../types";

/**
 * Human-in-the-loop rules: anything touching money or contracts above these limits
 * goes to the approvals inbox ("يسأل أولاً") instead of being sent directly.
 */
export const APPROVAL_POLICY = {
  maxDiscountPct: 10,
  maxTotalWithoutApproval: 10_000,
} as const;

export function quotationApprovalReasons(discountPct: number, totals: QuotationTotals, isNewClient: boolean) {
  const reasons: Reason<PolicyReasonCode>[] = [];
  if (discountPct > APPROVAL_POLICY.maxDiscountPct) {
    reasons.push({ code: "discountAboveLimit", params: { value: discountPct, limit: APPROVAL_POLICY.maxDiscountPct } });
  }
  if (totals.total > APPROVAL_POLICY.maxTotalWithoutApproval) {
    reasons.push({ code: "totalAboveLimit", params: { value: totals.total, limit: APPROVAL_POLICY.maxTotalWithoutApproval } });
  }
  if (reasons.length && isNewClient) reasons.push({ code: "newClient" });
  return reasons;
}

export function riskOf(reasons: Reason<PolicyReasonCode>[]): Risk {
  if (reasons.length >= 2) return "high";
  if (reasons.length === 1) return "medium";
  return "low";
}
