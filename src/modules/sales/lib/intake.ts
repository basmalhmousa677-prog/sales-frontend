import type { Channel, ExtractedField, IntakeResult } from "../types";
import { scoreLead } from "./qualification";

/**
 * MOCK of the intake agent (on the backend this is a Claude call with a JSON schema).
 * It extracts lead fields from Arabic / English / mixed messages using patterns,
 * returns a confidence per field, and never invents values: unknown → empty + 0.
 */

const PHONE = /(?:\+?962|0)\s?7[789]\s?\d{3}\s?\d{4}/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
const BUDGET = /(\d{1,3}(?:[,\s]\d{3})+|\d+(?:\.\d+)?)\s*(k|K|ألف|الف|آلاف)?\s*(?:دينار|JD|JOD|jd|jod)/;
const BUDGET_PREFIX = /(?:budget|ميزانية|ميزانيتنا|ميزانيته)[^\d]{0,15}(\d[\d,.\s]*)\s*(k|K|ألف|الف)?/i;
const NAME_PATTERNS = [
  /(?:معك|معكم|أنا|انا|اسمي)\s+([\u0600-\u06FF]+(?:\s+[\u0600-\u06FF]+)?)/,
  /(?:my name is|this is|i am|i'm)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i,
];
const COMPANY_PATTERNS = [
  /((?:شركة|مؤسسة|مطعم|مطاعم|صيدلية|صيدليات|مكتب|مركز|مدرسة|مستشفى)\s+[\u0600-\u06FF]+(?:\s+[\u0600-\u06FF]+)?)/,
  /(?:from|at)\s+([A-Z][\w&]*(?:\s+[A-Z][\w&]*){0,2})/,
];
const URGENT = /(ضروري|مستعجل|بأسرع وقت|هالأسبوع|هذا الأسبوع|urgent|asap|this week)/i;

/** Known needs → normalised label in the message's language. The real agent classifies freely. */
const NEEDS: [RegExp, { ar: string; en: string }][] = [
  [/(نقاط بيع|كاشير|\bpos\b|point of sale)/i, { ar: "نظام نقاط بيع", en: "POS system" }],
  [/(تطبيق|\bapp\b|\bmobile\b)/i, { ar: "تطبيق موبايل", en: "Mobile app" }],
  [/(موقع|website|web site)/i, { ar: "موقع إلكتروني", en: "Website" }],
  [/(\berp\b|محاسب|accounting)/i, { ar: "نظام محاسبة / ERP", en: "Accounting / ERP system" }],
  [/(موارد بشرية|\bhr\b|رواتب|payroll)/i, { ar: "نظام موارد بشرية", en: "HR system" }],
  [/(متجر|ecommerce|e-commerce|online store)/i, { ar: "متجر إلكتروني", en: "Online store" }],
];
const ARABIC = /[\u0600-\u06FF]/;

const field = <T,>(value: T, confidence: number): ExtractedField<T> => ({ value, confidence });

function firstMatch(text: string, patterns: RegExp[]) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

function parseBudget(text: string): number | null {
  const match = text.match(BUDGET) ?? text.match(BUDGET_PREFIX);
  if (!match) return null;
  let value = Number(match[1].replace(/[,\s]/g, ""));
  if (match[2]) value *= 1000;
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function extractLead(text: string, channel: Channel): IntakeResult {
  const phone = text.match(PHONE)?.[0].replace(/\s/g, "") ?? "";
  const email = text.match(EMAIL)?.[0] ?? "";
  const name = firstMatch(text, NAME_PATTERNS);
  const company = firstMatch(text, COMPANY_PATTERNS);
  const need = NEEDS.find(([pattern]) => pattern.test(text))?.[1][ARABIC.test(text) ? "ar" : "en"] ?? "";
  const budget = parseBudget(text);
  const urgent = URGENT.test(text);

  const score = scoreLead({ budget, need, phone, email, channel, urgent });
  // Rough token estimate × fast-tier price, so the UI can show cost per task.
  const tokens = Math.ceil(text.length / 3) + 600;
  const costUsd = Math.round(tokens * 0.000004 * 10000) / 10000;

  return {
    channel,
    fields: {
      name: field(name, name ? 0.82 : 0),
      company: field(company, company ? 0.78 : 0),
      phone: field(phone, phone ? 0.97 : 0),
      email: field(email, email ? 0.98 : 0),
      need: field(need, need ? 0.7 : 0),
      budget: field(budget, budget ? 0.88 : 0),
    },
    score,
    costUsd,
    model: "fast",
  };
}
