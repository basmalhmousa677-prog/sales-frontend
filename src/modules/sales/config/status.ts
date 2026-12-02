import type { Tone } from "@/shared/ui";
import type { ActivityType, Autonomy, DealStage, LeadGrade, LeadStatus, LostReason, OpenDealStage, QuotationStatus, Risk, SalesSettings } from "../types";

/**
 * Colours per status. Labels come from the i18n messages (`t.status.*`),
 * so one key drives both languages.
 */
export const leadStatusTone: Record<LeadStatus, Tone> = {
  new: "info",
  contacted: "warning",
  qualified: "success",
  lost: "neutral",
};

/** Order here = column order on the pipeline board. */
export const DEAL_STAGES: DealStage[] = ["new", "qualified", "proposal_sent", "negotiation", "won", "lost"];
export const OPEN_STAGES: OpenDealStage[] = ["new", "qualified", "proposal_sent", "negotiation"];
export const isOpenStage = (stage: DealStage): stage is OpenDealStage => stage !== "won" && stage !== "lost";

export const dealStageTone: Record<DealStage, Tone> = {
  new: "info",
  qualified: "primary",
  proposal_sent: "violet",
  negotiation: "warning",
  won: "success",
  lost: "neutral",
};

export const LOST_REASONS: LostReason[] = ["price", "competitor", "timing", "noBudget", "noResponse", "other"];
export const ACTIVITY_TYPES: ActivityType[] = ["call", "meeting", "message", "note"];

/** Proposed defaults (confirm in the requirements document, task 10). Each company can change them. */
export const DEFAULT_SETTINGS: SalesSettings = {
  stageProbabilities: { new: 10, qualified: 30, proposal_sent: 50, negotiation: 75, won: 100, lost: 0 },
  staleAfterDays: 7,
};

export const QUOTATION_STATUSES: QuotationStatus[] = ["draft", "pending_approval", "sent", "accepted", "rejected", "invoiced"];

export const quotationStatusTone: Record<QuotationStatus, Tone> = {
  draft: "neutral",
  pending_approval: "warning",
  sent: "info",
  accepted: "success",
  rejected: "danger",
  invoiced: "violet",
};

export const gradeTone: Record<LeadGrade, Tone> = { hot: "danger", warm: "warning", cold: "info" };

export const autonomyTone: Record<Autonomy, Tone> = { rules: "neutral", auto: "primary", ask: "warning" };

export const riskTone: Record<Risk, Tone> = { low: "success", medium: "warning", high: "danger" };
