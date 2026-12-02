"use server";

/**
 * Write side of the sales module (Server Actions).
 * Every action: validate → mutate → write an audit entry → refresh the UI.
 * REPLACE: call the FastAPI backend instead of the mock DB; keep names & result shapes.
 * SECURITY: add an auth/permission check at the top of each action once auth exists.
 */
import { refresh } from "next/cache";
import { hasFeature, sessionUser } from "@/shared/tenant/config";
import { getCurrentCompany } from "@/shared/tenant/server";
import { getDb, nextId, type SalesDb } from "../data/db";
import { extractLead } from "../lib/intake";
import { quotationApprovalReasons, riskOf } from "../lib/policies";
import { scoreLead } from "../lib/qualification";
import { computeTotals, roundMoney } from "../lib/quotation-math";
import { draftFollowUpMessage } from "../lib/followup-draft";
import { findStaleDeals, withProbability } from "../lib/pipeline";
import { suggestQuotation } from "../lib/quotation-suggest";
import { ACTIVITY_TYPES, DEAL_STAGES, LOST_REASONS, OPEN_STAGES, isOpenStage } from "../config/status";
import type {
  ActivityInput,
  ActivityType,
  Approval,
  ContactInput,
  Deal,
  FollowUpType,
  LostReason,
  PriceItemInput,
  QuotationSuggestion,
  SalesSettings,
  Autonomy,
  AgentId,
  AuditEntry,
  Channel,
  DealStage,
  FollowUpInput,
  IntakeResult,
  LeadInput,
  LeadScore,
  QuotationInput,
} from "../types";

export type ActionError = "notFound" | "invalid" | "invalidState" | "noteRequired" | "reasonRequired" | "featureDisabled";
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: ActionError };

const ok = <T,>(data: T): ActionResult<T> => ({ ok: true, data });
const fail = (error: ActionError): ActionResult<never> => ({ ok: false, error });

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

async function context() {
  const company = await getCurrentCompany();
  return { company, db: getDb(company.id), user: sessionUser.name };
}

function log(db: SalesDb, entry: Omit<AuditEntry, "id" | "at">) {
  db.audit.push({ id: nextId(db, "AU"), at: new Date().toISOString(), ...entry });
}

const isBlank = (value: unknown) => typeof value !== "string" || value.trim() === "";

// ---------------------------------------------------------------- Leads

/** An individual prospect has no company: the company field repeats the name. */
function normalizeLead(input: LeadInput): LeadInput {
  const kind = input.kind ?? "company";
  return { ...input, kind, company: kind === "individual" ? input.name.trim() : input.company };
}

function validLead(input: LeadInput) {
  return !isBlank(input.name) && !isBlank(input.company) && (!isBlank(input.phone) || !isBlank(input.email));
}

export async function saveLead(rawInput: LeadInput, id?: string): Promise<ActionResult<{ id: string }>> {
  const input = normalizeLead(rawInput);
  if (!validLead(input)) return fail("invalid");
  const { db, user } = await context();
  const score = scoreLead({ ...input, budget: input.budget ?? null });

  if (id) {
    const lead = db.leads.find((l) => l.id === id);
    if (!lead) return fail("notFound");
    Object.assign(lead, input, { score });
    log(db, { actor: { type: "human", name: user }, action: "lead.updated", target: { kind: "lead", id, label: lead.name } });
  } else {
    id = nextId(db, "L");
    db.leads.push({ kind: "company", ...input, id, createdAt: new Date().toISOString().slice(0, 10), score });
    log(db, { actor: { type: "human", name: user }, action: "lead.created", target: { kind: "lead", id, label: input.name } });
  }
  log(db, { actor: { type: "agent", agent: "qualification" }, autonomy: "auto", action: "lead.scored", target: { kind: "lead", id, label: input.name }, note: String(score.value), costUsd: 0.0012 });
  refresh();
  return ok({ id });
}

export async function addLeadContact(leadId: string, input: ContactInput): Promise<ActionResult<{ id: string }>> {
  if (isBlank(input.name) || (isBlank(input.phone) && isBlank(input.email))) return fail("invalid");
  const { db, user } = await context();
  const lead = db.leads.find((l) => l.id === leadId);
  if (!lead) return fail("notFound");
  const id = nextId(db, "CT");
  lead.contacts = [
    ...(lead.contacts ?? []),
    { id, name: input.name.trim(), role: input.role?.trim() || undefined, phone: input.phone?.trim() || undefined, email: input.email?.trim() || undefined },
  ];
  log(db, { actor: { type: "human", name: user }, action: "lead.contactAdded", target: { kind: "lead", id: leadId, label: lead.name }, note: input.name });
  refresh();
  return ok({ id });
}

export async function convertLeadToDeal(leadId: string, title: string, value: number): Promise<ActionResult<{ id: string }>> {
  if (isBlank(title) || !(value > 0)) return fail("invalid");
  const { db, user } = await context();
  const lead = db.leads.find((l) => l.id === leadId);
  if (!lead) return fail("notFound");
  if (lead.dealId) return fail("invalidState");

  const id = nextId(db, "D");
  db.deals.push({
    id,
    title: title.trim(),
    client: lead.company,
    leadId,
    value: roundMoney(value),
    stage: "new",
    owner: user,
    expectedClose: new Date(Date.now() + 30 * DAY).toISOString().slice(0, 10),
    language: lead.language,
    lastActivityAt: new Date().toISOString(),
  });
  lead.dealId = id;
  lead.status = "qualified";
  log(db, { actor: { type: "human", name: user }, action: "lead.converted", target: { kind: "deal", id, label: title } });
  refresh();
  return ok({ id });
}

// ---------------------------------------------------------------- Deals

/**
 * Rule 4 — one customer record: the won deal becomes a customer in the shared core once.
 * If the client already exists (an earlier won deal), the deal links to it instead.
 */
function ensureCustomer(db: SalesDb, deal: Deal, user: string) {
  if (deal.customerId && db.customers.some((c) => c.id === deal.customerId)) return deal.customerId;
  const key = deal.client.trim().toLowerCase();
  const existing = db.customers.find((c) => c.name.trim().toLowerCase() === key);
  if (existing) {
    deal.customerId = existing.id;
    return existing.id;
  }
  const id = nextId(db, "C");
  db.customers.push({ id, name: deal.client.trim(), fromDealId: deal.id, leadId: deal.leadId, createdAt: new Date().toISOString() });
  deal.customerId = id;
  log(db, { actor: { type: "human", name: user }, action: "customer.created", target: { kind: "customer", id, label: deal.client }, note: deal.id });
  return id;
}

function setStage(db: SalesDb, deal: Deal, stage: DealStage, user: string, lost?: { reason: LostReason; note?: string }) {
  const previous = deal.stage;
  deal.stage = stage;
  deal.closedAt = stage === "won" || stage === "lost" ? new Date().toISOString() : undefined;
  deal.lostReason = stage === "lost" ? lost?.reason : undefined;
  deal.lostNote = stage === "lost" ? lost?.note?.trim() || undefined : undefined;
  const target = { kind: "deal" as const, id: deal.id, label: deal.title };
  if (stage === "won") log(db, { actor: { type: "human", name: user }, action: "deal.won", target });
  else if (stage === "lost") log(db, { actor: { type: "human", name: user }, action: "deal.lost", target, note: deal.lostReason });
  else log(db, { actor: { type: "human", name: user }, action: "deal.moved", target, note: `${previous} → ${stage}` });
  if (stage === "won") ensureCustomer(db, deal, user);
}

export async function moveDeal(
  dealId: string,
  stage: DealStage,
  lost?: { reason: LostReason; note?: string },
): Promise<ActionResult<{ customerId?: string }>> {
  if (!DEAL_STAGES.includes(stage)) return fail("invalid");
  if (stage === "lost" && (!lost || !LOST_REASONS.includes(lost.reason))) return fail("reasonRequired");
  if (stage === "lost" && lost?.reason === "other" && isBlank(lost.note)) return fail("reasonRequired");
  const { db, user } = await context();
  const deal = db.deals.find((d) => d.id === dealId);
  if (!deal) return fail("notFound");
  if (deal.stage === stage) return ok({ customerId: deal.customerId });
  setStage(db, deal, stage, user, lost);
  refresh();
  return ok({ customerId: deal.customerId });
}

const followUpTypeFor: Record<ActivityType, FollowUpType> = { call: "call", meeting: "meeting", message: "whatsapp", note: "task" };

/** Calls, meetings, messages and notes on a deal, with an optional next follow-up. */
export async function logActivity(dealId: string, input: ActivityInput): Promise<ActionResult<{ id: string; followUpId?: string }>> {
  if (!ACTIVITY_TYPES.includes(input.type) || isBlank(input.summary)) return fail("invalid");
  if (input.nextFollowUpAt && Number.isNaN(new Date(input.nextFollowUpAt).getTime())) return fail("invalid");
  const { db, user } = await context();
  const deal = db.deals.find((d) => d.id === dealId);
  if (!deal) return fail("notFound");

  const now = new Date().toISOString();
  const id = nextId(db, "AC");
  let followUpId: string | undefined;
  if (input.nextFollowUpAt) {
    followUpId = nextId(db, "F");
    db.followUps.push({
      id: followUpId,
      title: `متابعة: ${deal.title} — ${deal.client}`,
      type: followUpTypeFor[input.type],
      dueAt: new Date(input.nextFollowUpAt).toISOString(),
      done: false,
      related: { kind: "deal", id: deal.id, label: `${deal.title} — ${deal.client}` },
      owner: user,
      createdBy: "human",
    });
    log(db, { actor: { type: "human", name: user }, action: "followUp.created", target: { kind: "followUp", id: followUpId, label: deal.title } });
  }
  db.activities.push({ id, dealId, type: input.type, summary: input.summary.trim(), at: now, by: user, followUpId });
  deal.lastActivityAt = now;
  log(db, { actor: { type: "human", name: user }, action: "activity.logged", target: { kind: "deal", id: dealId, label: deal.title }, note: input.type });
  refresh();
  return ok({ id, followUpId });
}

// ---------------------------------------------------------------- Settings & price list

export async function updateSettings(input: SalesSettings): Promise<ActionResult> {
  const probabilities = input.stageProbabilities;
  const validProbability = (value: number) => Number.isFinite(value) && value >= 0 && value <= 100;
  if (!OPEN_STAGES.every((stage) => validProbability(probabilities[stage]))) return fail("invalid");
  if (!Number.isInteger(input.staleAfterDays) || input.staleAfterDays < 1 || input.staleAfterDays > 90) return fail("invalid");
  const { db, user } = await context();
  const open = Object.fromEntries(OPEN_STAGES.map((stage) => [stage, Math.round(probabilities[stage])])) as Record<(typeof OPEN_STAGES)[number], number>;
  // Closed stages are fixed: won is certain, lost is zero.
  db.settings = { stageProbabilities: { ...open, won: 100, lost: 0 }, staleAfterDays: input.staleAfterDays };
  log(db, { actor: { type: "human", name: user }, action: "settings.updated", target: { kind: "settings", id: "sales", label: "settings" } });
  refresh();
  return ok(undefined);
}

export async function savePriceItem(input: PriceItemInput, id?: string): Promise<ActionResult<{ id: string }>> {
  if (isBlank(input.name) || isBlank(input.unit) || !(input.unitPrice >= 0)) return fail("invalid");
  const { db, user } = await context();
  const clean = {
    ...input,
    name: input.name.trim(),
    unit: input.unit.trim(),
    unitPrice: roundMoney(input.unitPrice),
    keywords: input.keywords.map((k) => k.trim()).filter(Boolean),
  };
  if (id) {
    const item = db.priceList.find((p) => p.id === id);
    if (!item) return fail("notFound");
    Object.assign(item, clean);
  } else {
    id = nextId(db, "P");
    db.priceList.push({ ...clean, id });
  }
  log(db, { actor: { type: "human", name: user }, action: "priceList.updated", target: { kind: "settings", id, label: clean.name } });
  refresh();
  return ok({ id });
}


// ---------------------------------------------------------------- Follow-ups

export async function createFollowUp(input: FollowUpInput): Promise<ActionResult<{ id: string }>> {
  if (isBlank(input.title) || Number.isNaN(new Date(input.dueAt).getTime())) return fail("invalid");
  const { db, user } = await context();
  const id = nextId(db, "F");
  db.followUps.push({ ...input, title: input.title.trim(), id, done: false, owner: user, createdBy: "human" });
  log(db, { actor: { type: "human", name: user }, action: "followUp.created", target: { kind: "followUp", id, label: input.title } });
  refresh();
  return ok({ id });
}

export async function toggleFollowUp(id: string): Promise<ActionResult> {
  const { db, user } = await context();
  const followUp = db.followUps.find((f) => f.id === id);
  if (!followUp) return fail("notFound");
  followUp.done = !followUp.done;
  followUp.doneAt = followUp.done ? new Date().toISOString() : undefined;
  if (followUp.done) {
    log(db, { actor: { type: "human", name: user }, action: "followUp.completed", target: { kind: "followUp", id, label: followUp.title } });
  }
  refresh();
  return ok(undefined);
}

/** Rule-based agent ("يتّبع القواعد"): follow up 3 days after a quotation is sent. */
function scheduleQuotationFollowUp(db: SalesDb, quotationId: string, owner: string, deal?: Deal) {
  const id = nextId(db, "F");
  db.followUps.push({
    id,
    title: `متابعة عرض السعر ${quotationId}`,
    type: "call",
    dueAt: new Date(Date.now() + 3 * DAY).toISOString(),
    done: false,
    related: deal ? { kind: "deal", id: deal.id, label: `${deal.title} — ${deal.client}` } : { kind: "quotation", id: quotationId, label: quotationId },
    owner,
    createdBy: "agent",
  });
  log(db, { actor: { type: "agent", agent: "followUp" }, autonomy: "rules", action: "followUp.scheduled", target: { kind: "followUp", id, label: quotationId } });
}

// ---------------------------------------------------------------- Quotations

function validQuotation(input: QuotationInput) {
  return (
    !isBlank(input.client) &&
    input.items.length > 0 &&
    input.items.every((item) => !isBlank(item.description) && item.quantity > 0 && item.unitPrice >= 0) &&
    input.discountPct >= 0 &&
    input.discountPct <= 100
  );
}

export async function saveQuotation(input: QuotationInput, submit: boolean): Promise<ActionResult<{ id: string; status: string }>> {
  if (!validQuotation(input)) return fail("invalid");
  const { db, company, user } = await context();
  const id = nextId(db, "QT");
  db.quotations.push({
    id,
    client: input.client.trim(),
    leadId: input.leadId,
    dealId: input.dealId && db.deals.some((d) => d.id === input.dealId) ? input.dealId : undefined,
    date: new Date().toISOString().slice(0, 10),
    validUntil: input.validUntil,
    // Rule 3: a price-list reference that doesn't exist is removed.
    items: input.items.map((item, index) => ({
      ...item,
      id: `i${index + 1}`,
      description: item.description.trim(),
      priceItemId: item.priceItemId && db.priceList.some((p) => p.id === item.priceItemId) ? item.priceItemId : undefined,
    })),
    discountPct: input.discountPct,
    taxRate: company.taxRate,
    status: "draft",
    notes: input.notes,
  });
  log(db, { actor: { type: "human", name: user }, action: "quotation.created", target: { kind: "quotation", id, label: id }, note: input.suggested ? "suggested" : undefined });
  const status = submit ? submitInternal(db, id, user, company.features) : "draft";
  refresh();
  return ok({ id, status });
}

/** Send a quotation, or route it to the approvals inbox when policy says so. */
function submitInternal(db: SalesDb, id: string, user: string, features: string[]) {
  const quotation = db.quotations.find((q) => q.id === id)!;
  const totals = computeTotals(quotation.items, quotation.discountPct, quotation.taxRate);
  const isNewClient = !db.customers.some((c) => c.name.trim().toLowerCase() === quotation.client.trim().toLowerCase());
  const reasons = features.includes("sales.approvals") ? quotationApprovalReasons(quotation.discountPct, totals, isNewClient) : [];

  if (reasons.length) {
    quotation.status = "pending_approval";
    const approval: Approval = {
      id: nextId(db, "A"),
      kind: "quotation.send",
      agent: "quotation",
      target: { kind: "quotation", id, label: id },
      amount: totals.total,
      reasons,
      risk: riskOf(reasons),
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    db.approvals.push(approval);
    log(db, { actor: { type: "agent", agent: "quotation" }, autonomy: "ask", action: "quotation.submitted", target: { kind: "quotation", id, label: id }, note: approval.id, costUsd: 0.018 });
    return quotation.status;
  }

  quotation.status = "sent";
  log(db, { actor: { type: "human", name: user }, action: "quotation.sent", target: { kind: "quotation", id, label: id } });
  afterQuotationSent(db, id, user);
  return quotation.status;
}

/** A sent quotation moves its deal to "proposal sent", logs it, and schedules the 3-day follow-up. */
function afterQuotationSent(db: SalesDb, quotationId: string, user: string) {
  const quotation = db.quotations.find((q) => q.id === quotationId)!;
  const deal = quotation.dealId ? db.deals.find((d) => d.id === quotation.dealId) : undefined;
  if (deal) {
    if (deal.stage === "new" || deal.stage === "qualified") setStage(db, deal, "proposal_sent", user);
    const now = new Date().toISOString();
    db.activities.push({ id: nextId(db, "AC"), dealId: deal.id, type: "message", summary: `أُرسل عرض السعر ${quotationId}`, at: now, by: user });
    deal.lastActivityAt = now;
  }
  scheduleQuotationFollowUp(db, quotationId, user, deal);
}

export async function submitQuotation(id: string): Promise<ActionResult<{ status: string }>> {
  const { db, user, company } = await context();
  const quotation = db.quotations.find((q) => q.id === id);
  if (!quotation) return fail("notFound");
  if (quotation.status !== "draft") return fail("invalidState");
  const status = submitInternal(db, id, user, company.features);
  refresh();
  return ok({ status });
}

export async function recordQuotationOutcome(id: string, outcome: "accepted" | "rejected"): Promise<ActionResult> {
  const { db, user } = await context();
  const quotation = db.quotations.find((q) => q.id === id);
  if (!quotation) return fail("notFound");
  if (quotation.status !== "sent") return fail("invalidState");
  quotation.status = outcome;
  log(db, { actor: { type: "human", name: user }, action: outcome === "accepted" ? "quotation.accepted" : "quotation.rejected", target: { kind: "quotation", id, label: id } });
  // Accepted wins the deal (and creates the customer once). A rejection only moves the
  // deal back to negotiation: marking it lost, with a reason, is a person's call.
  const deal = quotation.dealId ? db.deals.find((d) => d.id === quotation.dealId) : undefined;
  if (deal && outcome === "accepted" && deal.stage !== "won") setStage(db, deal, "won", user);
  else if (deal && outcome === "rejected" && deal.stage === "proposal_sent") setStage(db, deal, "negotiation", user);
  refresh();
  return ok(undefined);
}

/** Hand-off to Finance through the core (JoFotara e-invoice is issued there). */
export async function convertQuotationToInvoice(id: string): Promise<ActionResult<{ invoiceRef: string }>> {
  const { db, user } = await context();
  const quotation = db.quotations.find((q) => q.id === id);
  if (!quotation) return fail("notFound");
  if (quotation.status !== "accepted") return fail("invalidState");
  db.counters.INV = (db.counters.INV ?? 0) + 1;
  const invoiceRef = `INV-${new Date().getFullYear()}-${String(db.counters.INV).padStart(4, "0")}`;
  quotation.status = "invoiced";
  quotation.invoiceRef = invoiceRef;
  // Finance invoices a customer, never a lead: make sure the record exists.
  const deal = quotation.dealId ? db.deals.find((d) => d.id === quotation.dealId) : undefined;
  if (deal) ensureCustomer(db, deal, user);
  log(db, { actor: { type: "human", name: user }, action: "quotation.invoiced", target: { kind: "quotation", id, label: id }, note: invoiceRef });
  refresh();
  return ok({ invoiceRef });
}

// ---------------------------------------------------------------- Approvals

export async function decideApproval(id: string, decision: "approved" | "rejected", note?: string, editedDraft?: string): Promise<ActionResult> {
  if (decision === "rejected" && isBlank(note)) return fail("noteRequired");
  const { db, user } = await context();
  const approval = db.approvals.find((a) => a.id === id);
  if (!approval) return fail("notFound");
  if (approval.status !== "pending") return fail("invalidState");

  approval.status = decision;
  approval.decidedAt = new Date().toISOString();
  approval.decidedBy = user;
  approval.note = note?.trim() || undefined;
  log(db, {
    actor: { type: "human", name: user },
    action: decision === "approved" ? "approval.approved" : "approval.rejected",
    target: { kind: "approval", id, label: approval.target.label },
    note: approval.note,
  });

  if (approval.kind === "quotation.send") {
    const quotation = db.quotations.find((q) => q.id === approval.target.id);
    if (quotation?.status === "pending_approval") {
      if (decision === "approved") {
        quotation.status = "sent";
        log(db, { actor: { type: "agent", agent: "quotation" }, autonomy: "ask", action: "quotation.sent", target: { kind: "quotation", id: quotation.id, label: quotation.id }, approvedBy: user });
        afterQuotationSent(db, quotation.id, user);
      } else {
        quotation.status = "draft";
      }
    }
  }

  if (approval.kind === "message.send" && decision === "approved") {
    if (!isBlank(editedDraft)) approval.draft = editedDraft!.trim();
    // REPLACE: the platform's messaging service sends it (email now; WhatsApp is future platform work).
    log(db, { actor: { type: "agent", agent: "followUp" }, autonomy: "ask", action: "message.sent", target: approval.target, approvedBy: user });
    const deal = approval.target.kind === "deal" ? db.deals.find((d) => d.id === approval.target.id) : undefined;
    if (deal) {
      const now = new Date().toISOString();
      const firstLine = approval.draft?.split("\n").find((line) => line.trim()) ?? "";
      db.activities.push({ id: nextId(db, "AC"), dealId: deal.id, type: "message", summary: `رسالة متابعة: ${firstLine}`, at: now, by: user });
      deal.lastActivityAt = now;
    }
  }
  refresh();
  return ok(undefined);
}

// ---------------------------------------------------------------- Quotation agent

/** Proposes lines from the deal, the company's prices and similar past quotations. Nothing is saved. */
export async function suggestQuotationItems(dealId: string): Promise<ActionResult<QuotationSuggestion>> {
  const { db } = await context();
  const deal = db.deals.find((d) => d.id === dealId);
  if (!deal) return fail("notFound");
  const lead = db.leads.find((l) => l.id === deal.leadId);
  const suggestion = suggestQuotation(deal, lead, db.priceList, db.quotations);
  log(db, {
    actor: { type: "agent", agent: "quotation" },
    autonomy: "ask",
    action: "quotation.suggested",
    target: { kind: "deal", id: deal.id, label: deal.title },
    note: suggestion.dropped ? `dropped:${suggestion.dropped}` : undefined,
    costUsd: suggestion.costUsd,
  });
  refresh();
  return ok(suggestion);
}

// ---------------------------------------------------------------- Follow-up agent

function draftFor(db: SalesDb, deal: Deal, reason: "overdueFollowUp" | "noActivity") {
  const lead = db.leads.find((l) => l.id === deal.leadId);
  const quotation = db.quotations.filter((q) => q.dealId === deal.id && q.status === "sent").sort((a, b) => b.date.localeCompare(a.date))[0];
  const draft = draftFollowUpMessage({
    language: deal.language ?? lead?.language ?? "ar",
    contactName: lead?.name ?? deal.client,
    dealTitle: deal.title,
    reason,
    quotationId: quotation?.id,
  });
  const approval: Approval = {
    id: nextId(db, "A"),
    kind: "message.send",
    agent: "followUp",
    target: { kind: "deal", id: deal.id, label: lead ? `${lead.name} — ${deal.client}` : deal.client },
    reasons: [{ code: "externalMessage" }],
    risk: "low",
    status: "pending",
    createdAt: new Date().toISOString(),
    draft,
  };
  db.approvals.push(approval);
  log(db, { actor: { type: "agent", agent: "followUp" }, autonomy: "ask", action: "followUp.drafted", target: { kind: "deal", id: deal.id, label: deal.title }, note: approval.id, costUsd: 0.0035 });
  return approval.id;
}

/** Drafts follow-up messages for stale deals (all, or the ones given). Each waits in the approvals inbox. */
export async function draftFollowUps(dealIds?: string[]): Promise<ActionResult<{ count: number }>> {
  const { db } = await context();
  const pending = new Set(db.approvals.filter((a) => a.kind === "message.send" && a.status === "pending").map((a) => a.target.id));
  const stale = findStaleDeals({
    deals: db.deals.map((d) => withProbability(d, db.settings.stageProbabilities)),
    followUps: db.followUps,
    quotations: db.quotations,
    staleAfterDays: db.settings.staleAfterDays,
    now: Date.now(),
    pendingDraftDealIds: pending,
  }).filter((item) => !item.hasPendingDraft && (!dealIds || dealIds.includes(item.deal.id)));

  if (dealIds?.length === 1 && stale.length === 0) {
    // One specific deal that isn't stale: still allowed, as a plain check-in.
    const deal = db.deals.find((d) => d.id === dealIds[0]);
    if (!deal) return fail("notFound");
    if (!isOpenStage(deal.stage) || pending.has(deal.id)) return fail("invalidState");
    draftFor(db, deal, "noActivity");
    refresh();
    return ok({ count: 1 });
  }
  for (const item of stale) draftFor(db, db.deals.find((d) => d.id === item.deal.id)!, item.reason);
  refresh();
  return ok({ count: stale.length });
}


// ---------------------------------------------------------------- AI intake

export async function runIntake(text: string, channel: Channel): Promise<ActionResult<IntakeResult>> {
  const { db, company } = await context();
  if (!hasFeature(company, "sales.aiIntake")) return fail("featureDisabled");
  if (isBlank(text) || text.length > 5000) return fail("invalid");
  const result = extractLead(text, channel);
  log(db, { actor: { type: "agent", agent: "intake" }, autonomy: "auto", action: "lead.extracted", note: channel, costUsd: result.costUsd });
  refresh();
  return ok(result);
}

/** Human confirms (and may correct) what the agent extracted. */
export async function confirmIntake(input: LeadInput, score: LeadScore): Promise<ActionResult<{ id: string }>> {
  if (!validLead(input)) return fail("invalid");
  const { db, user, company } = await context();
  if (!hasFeature(company, "sales.aiIntake")) return fail("featureDisabled");
  const id = nextId(db, "L");
  db.leads.push({ kind: "company", ...input, id, status: "new", createdAt: new Date().toISOString().slice(0, 10), score });
  log(db, { actor: { type: "human", name: user }, action: "lead.created", target: { kind: "lead", id, label: input.name }, note: "intake" });
  log(db, { actor: { type: "agent", agent: "qualification" }, autonomy: "auto", action: "lead.scored", target: { kind: "lead", id, label: input.name }, note: String(score.value), costUsd: 0.0012 });

  const followUpId = nextId(db, "F");
  db.followUps.push({
    id: followUpId,
    title: `تواصل أولي مع ${input.name}`,
    type: input.channel === "whatsapp" ? "whatsapp" : "call",
    dueAt: new Date(Date.now() + DAY).toISOString(),
    done: false,
    related: { kind: "lead", id, label: input.name },
    owner: user,
    createdBy: "agent",
  });
  log(db, { actor: { type: "agent", agent: "followUp" }, autonomy: "rules", action: "followUp.scheduled", target: { kind: "followUp", id: followUpId, label: input.name } });
  refresh();
  return ok({ id });
}

// ---------------------------------------------------------------- Agents

export async function setAgentAutonomy(agentId: AgentId, autonomy: Autonomy): Promise<ActionResult> {
  if (!["rules", "auto", "ask"].includes(autonomy)) return fail("invalid");
  const { db } = await context();
  const agent = db.agents.find((a) => a.id === agentId);
  if (!agent) return fail("notFound");
  agent.autonomy = autonomy;
  refresh();
  return ok(undefined);
}
