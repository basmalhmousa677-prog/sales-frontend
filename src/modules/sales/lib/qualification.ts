import type { Channel, LeadGrade, LeadScore, QualificationReasonCode, Reason } from "../types";

/**
 * Lead qualification ("يقرّر وحده" — low risk, decided by the agent).
 * Deterministic, explainable scoring: every point comes with a reason code
 * that the UI translates. The real agent replaces the signal extraction,
 * not this scoring, so results stay auditable.
 */
export type QualificationSignals = {
  budget?: number | null;
  need?: string;
  phone?: string;
  email?: string;
  channel: Channel;
  urgent?: boolean;
};

const WARM_CHANNELS: Channel[] = ["referral", "phone", "whatsapp"];
export const HIGH_BUDGET = 10_000;

export function scoreLead(signals: QualificationSignals): LeadScore {
  let value = 20;
  const reasons: Reason<QualificationReasonCode>[] = [];

  if (signals.budget && signals.budget > 0) {
    value += 20;
    reasons.push({ code: "hasBudget", params: { value: signals.budget } });
    if (signals.budget >= HIGH_BUDGET) {
      value += 10;
      reasons.push({ code: "highBudget" });
    }
  }
  if (signals.need && signals.need.trim().length > 3) {
    value += 15;
    reasons.push({ code: "clearNeed" });
  } else {
    value -= 5;
    reasons.push({ code: "vague" });
  }
  if (signals.urgent) {
    value += 15;
    reasons.push({ code: "urgent" });
  }
  if (signals.phone || signals.email) {
    value += 10;
    reasons.push({ code: "hasContact" });
  } else {
    value -= 10;
    reasons.push({ code: "missingContact" });
  }
  if (WARM_CHANNELS.includes(signals.channel)) {
    value += 10;
    reasons.push({ code: "warmChannel" });
  }

  value = Math.max(0, Math.min(100, value));
  return { value, grade: gradeOf(value), reasons, scoredBy: "agent" };
}

export function gradeOf(value: number): LeadGrade {
  if (value >= 70) return "hot";
  if (value >= 45) return "warm";
  return "cold";
}
