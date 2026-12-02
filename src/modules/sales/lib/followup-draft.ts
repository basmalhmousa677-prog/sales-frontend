import type { ClientLanguage, StaleReason } from "../types";

/**
 * Follow-up agent, drafting part — SIMULATION.
 * On the server this is a Claude call that writes in the client's language;
 * the output is only ever a draft that waits in the approvals inbox.
 * Names and references here come from company records, never invented.
 */
export type DraftInput = {
  language: ClientLanguage;
  contactName: string;
  dealTitle: string;
  reason: StaleReason;
  quotationId?: string;
};

export function draftFollowUpMessage({ language, contactName, dealTitle, reason, quotationId }: DraftInput) {
  if (language === "en") {
    const about = quotationId ? `the quotation ${quotationId} for ${dealTitle}` : dealTitle;
    const opener = reason === "overdueFollowUp" ? "I wanted to follow up as promised on" : "It has been a little while since we last spoke about";
    return `Hi ${contactName},\n\n${opener} ${about}. Do you have any questions, or would it help to set up a short call this week?\n\nBest regards,\nThe sales team`;
  }
  const about = quotationId ? `عرض السعر ${quotationId} الخاص بـ${dealTitle}` : dealTitle;
  const opener = reason === "overdueFollowUp" ? "حابين نتابع معك مثل ما اتفقنا بخصوص" : "صار إلنا فترة ما حكينا بخصوص";
  return `مرحباً ${contactName}،\n\n${opener} ${about}. إذا عندك أي استفسار أو حابب نرتّب مكالمة قصيرة هالأسبوع، احكيلنا الوقت المناسب إلك.\n\nمع التحية،\nفريق المبيعات`;
}
