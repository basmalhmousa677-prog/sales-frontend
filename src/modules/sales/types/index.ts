/**
 * Domain types for the sales module — the contract with the backend (FastAPI).
 * Keep these in sync with the API schemas.
 */

export type ID = string;
export type Ref = { kind: "lead" | "deal" | "quotation" | "followUp" | "approval" | "customer" | "settings"; id: ID; label: string };

// ---------- Leads ----------
export type Channel = "whatsapp" | "voice" | "email" | "phone" | "web" | "referral";
export type LeadStatus = "new" | "contacted" | "qualified" | "lost";
export type LeadGrade = "hot" | "warm" | "cold";

export type QualificationReasonCode =
  | "hasBudget"
  | "highBudget"
  | "urgent"
  | "clearNeed"
  | "hasContact"
  | "missingContact"
  | "vague"
  | "warmChannel";

export type Reason<C extends string> = { code: C; params?: Record<string, string | number> };

export type LeadScore = {
  value: number;
  grade: LeadGrade;
  reasons: Reason<QualificationReasonCode>[];
  scoredBy: "agent" | "human";
};

/** Language the client writes in — follow-up drafts use it. */
export type ClientLanguage = "ar" | "en";
export type LeadKind = "company" | "individual";

/** A person at the prospect (the lead itself holds the primary contact). */
export type Contact = { id: ID; name: string; role?: string; phone?: string; email?: string };
export type ContactInput = Omit<Contact, "id">;

export type Lead = {
  id: ID;
  /** Company or individual prospect. For an individual, `company` repeats the name. */
  kind: LeadKind;
  name: string;
  company: string;
  phone: string;
  email: string;
  channel: Channel;
  status: LeadStatus;
  createdAt: string;
  need?: string;
  budget?: number;
  notes?: string;
  score?: LeadScore;
  dealId?: ID;
  language?: ClientLanguage;
  /** Extra people at the prospect. */
  contacts?: Contact[];
};

export type LeadInput = Pick<Lead, "name" | "company" | "phone" | "email" | "channel" | "status"> &
  Partial<Pick<Lead, "kind" | "need" | "budget" | "notes" | "language">>;

// ---------- Deals ----------
/** Pipeline stages from the department file. "won" and "lost" are closed. */
export type DealStage = "new" | "qualified" | "proposal_sent" | "negotiation" | "won" | "lost";
export type OpenDealStage = Exclude<DealStage, "won" | "lost">;
export type LostReason = "price" | "competitor" | "timing" | "noBudget" | "noResponse" | "other";

export type Deal = {
  id: ID;
  title: string;
  client: string;
  leadId?: ID;
  value: number;
  stage: DealStage;
  owner: string;
  expectedClose: string;
  /** When it was won or lost (ISO). */
  closedAt?: string;
  lostReason?: LostReason;
  lostNote?: string;
  /** Set once when the deal is won: the customer record in the shared core. */
  customerId?: ID;
  language?: ClientLanguage;
  /** Last call/meeting/message/note logged on the deal (ISO). */
  lastActivityAt?: string;
};

/** Win probability (0–100) per stage. Each company can change these. */
export type StageProbabilities = Record<DealStage, number>;

/** A deal as the screens see it: probability comes from the company's stage table. */
export type DealView = Deal & { probability: number };

// ---------- Activities ----------
export type ActivityType = "call" | "meeting" | "message" | "note";

export type Activity = {
  id: ID;
  dealId: ID;
  type: ActivityType;
  summary: string;
  at: string;
  by: string;
  /** Follow-up created from "next follow-up" on this activity. */
  followUpId?: ID;
};

export type ActivityInput = { type: ActivityType; summary: string; nextFollowUpAt?: string };

// ---------- Customers (shared core) ----------
/** A real customer. Created once, from a won deal; Operations and Finance read it. */
export type Customer = { id: ID; name: string; fromDealId: ID; leadId?: ID; createdAt: string };

// ---------- Company price list ----------
export type PriceItem = { id: ID; name: string; unit: string; unitPrice: number; keywords: string[]; active: boolean };
export type PriceItemInput = Omit<PriceItem, "id">;

export type SalesSettings = {
  stageProbabilities: StageProbabilities;
  /** Follow-up agent: a deal with no activity for this many days is "stale". */
  staleAfterDays: number;
};

// ---------- Follow-ups ----------
export type FollowUpType = "call" | "email" | "meeting" | "whatsapp" | "task";

export type FollowUp = {
  id: ID;
  title: string;
  type: FollowUpType;
  dueAt: string;
  done: boolean;
  doneAt?: string;
  related?: Ref;
  owner: string;
  createdBy: "human" | "agent";
  notes?: string;
};

export type FollowUpInput = Pick<FollowUp, "title" | "type" | "dueAt"> & { related?: Ref; notes?: string };

// ---------- Quotations ----------
export type QuotationStatus = "draft" | "pending_approval" | "sent" | "accepted" | "rejected" | "invoiced";

export type QuotationItem = { id: ID; description: string; quantity: number; unitPrice: number; priceItemId?: ID };

export type Quotation = {
  id: ID;
  client: string;
  leadId?: ID;
  dealId?: ID;
  date: string;
  validUntil: string;
  items: QuotationItem[];
  /** 0–100 */
  discountPct: number;
  taxRate: number;
  status: QuotationStatus;
  notes?: string;
  invoiceRef?: string;
};

export type QuotationInput = Pick<Quotation, "client" | "validUntil" | "items" | "discountPct"> & {
  leadId?: ID;
  dealId?: ID;
  /** Items came from the quotation agent's suggestion. */
  suggested?: boolean;
  notes?: string;
};

export type QuotationTotals = { subtotal: number; discount: number; taxable: number; tax: number; total: number };

// ---------- AI agents, approvals, audit ----------
export type AgentId = "intake" | "qualification" | "quotation" | "followUp" | "forecast";
/** The three autonomy levels from the proposal. */
export type Autonomy = "rules" | "auto" | "ask";
export type ModelTier = "fast" | "capable";

export type AgentProfile = { id: AgentId; autonomy: Autonomy; model: ModelTier; monthlyBudgetUsd: number };

export type PolicyReasonCode = "discountAboveLimit" | "totalAboveLimit" | "externalMessage" | "newClient";
export type Risk = "low" | "medium" | "high";

export type ApprovalKind = "quotation.send" | "message.send";

export type Approval = {
  id: ID;
  kind: ApprovalKind;
  agent: AgentId;
  target: Ref;
  amount?: number;
  reasons: Reason<PolicyReasonCode>[];
  risk: Risk;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  /** e.g. the message the agent wants to send. */
  draft?: string;
  decidedAt?: string;
  decidedBy?: string;
  note?: string;
};

export type AuditAction =
  | "lead.extracted"
  | "lead.created"
  | "lead.updated"
  | "lead.scored"
  | "lead.converted"
  | "deal.moved"
  | "deal.won"
  | "deal.lost"
  | "activity.logged"
  | "customer.created"
  | "settings.updated"
  | "priceList.updated"
  | "lead.contactAdded"
  | "quotation.suggested"
  | "followUp.drafted"
  | "message.sent"
  | "quotation.created"
  | "quotation.submitted"
  | "quotation.sent"
  | "quotation.accepted"
  | "quotation.rejected"
  | "quotation.invoiced"
  | "approval.approved"
  | "approval.rejected"
  | "followUp.created"
  | "followUp.completed"
  | "followUp.scheduled"
  | "forecast.generated";

export type Actor = { type: "agent"; agent: AgentId } | { type: "human"; name: string };

export type AuditEntry = {
  id: ID;
  at: string;
  actor: Actor;
  autonomy?: Autonomy;
  action: AuditAction;
  target?: Ref;
  note?: string;
  costUsd?: number;
  approvedBy?: string;
};

// ---------- Revenue & forecast ----------
/** `month` is "YYYY-MM". */
export type RevenuePoint = { month: string; revenue: number; target: number };

export type ForecastModelId = "linear" | "holt" | "drift";

export type ForecastPoint = { month: string; actual?: number; forecast?: number; low?: number; high?: number };

export type ForecastResult = {
  model: ForecastModelId;
  /** Mean absolute percentage error on the held-out months, in %. */
  mape: number;
  candidates: { model: ForecastModelId; mape: number }[];
  holdoutMonths: number;
  series: ForecastPoint[];
  /** Pipeline value weighted by probability, per expected-close month. */
  weightedPipeline: Record<string, number>;
};

// ---------- Follow-up agent ----------
export type StaleReason = "overdueFollowUp" | "noActivity";
export type StaleDeal = { deal: DealView; reason: StaleReason; days: number; hasPendingDraft: boolean };

// ---------- Quotation agent ----------
export type SuggestedItem = { priceItemId: ID; description: string; quantity: number; unitPrice: number; source: "keyword" | "similarQuote" };
export type QuotationSuggestion = { items: SuggestedItem[]; similarQuoteIds: ID[]; dropped: number; costUsd: number };

// ---------- Intake ----------
export type ExtractedField<T = string> = { value: T; confidence: number };

export type IntakeResult = {
  channel: Channel;
  fields: {
    name: ExtractedField;
    company: ExtractedField;
    phone: ExtractedField;
    email: ExtractedField;
    need: ExtractedField;
    budget: ExtractedField<number | null>;
  };
  score: LeadScore;
  costUsd: number;
  model: ModelTier;
};
