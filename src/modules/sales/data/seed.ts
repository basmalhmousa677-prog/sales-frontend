/**
 * Synthetic data only (proposal rule: no real data). One seed per company,
 * so switching company in the top bar shows tenant separation.
 */
import { DEFAULT_SETTINGS } from "../config/status";
import { scoreLead } from "../lib/qualification";
import type {
  Activity,
  AgentProfile,
  Approval,
  AuditEntry,
  Customer,
  Deal,
  FollowUp,
  Lead,
  PriceItem,
  Quotation,
  RevenuePoint,
  SalesSettings,
} from "../types";

export type SalesDb = {
  leads: Lead[];
  deals: Deal[];
  activities: Activity[];
  /** Stand-in for the shared core's customer table. */
  customers: Customer[];
  /** The company's own prices: quotations are priced from here. */
  priceList: PriceItem[];
  settings: SalesSettings;
  quotations: Quotation[];
  followUps: FollowUp[];
  approvals: Approval[];
  audit: AuditEntry[];
  revenue: RevenuePoint[];
  agents: AgentProfile[];
  counters: Record<string, number>;
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();
const day = (offsetDays: number) => at(offsetDays * DAY).slice(0, 10);

/** Last `count` months ending with the current one, as "YYYY-MM". */
function lastMonths(count: number) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

function revenueSeries(values: number[], targets: number[]): RevenuePoint[] {
  return lastMonths(values.length).map((month, i) => ({ month, revenue: values[i], target: targets[i] }));
}

/** Autonomy levels from the department file. */
const defaultAgents = (): AgentProfile[] => [
  { id: "intake", autonomy: "auto", model: "fast", monthlyBudgetUsd: 15 },
  { id: "qualification", autonomy: "auto", model: "fast", monthlyBudgetUsd: 10 },
  { id: "quotation", autonomy: "ask", model: "capable", monthlyBudgetUsd: 25 },
  { id: "followUp", autonomy: "ask", model: "fast", monthlyBudgetUsd: 8 },
  { id: "forecast", autonomy: "rules", model: "fast", monthlyBudgetUsd: 5 },
];

function lead(partial: Omit<Lead, "score" | "kind"> & { kind?: Lead["kind"]; urgent?: boolean }): Lead {
  const { urgent, ...rest } = partial;
  return { kind: "company", language: "ar", ...rest, score: scoreLead({ ...rest, urgent }) };
}

const settings = (): SalesSettings => structuredClone(DEFAULT_SETTINGS);
const price = (id: string, name: string, unit: string, unitPrice: number, keywords: string[]): PriceItem => ({ id, name, unit, unitPrice, keywords, active: true });

function seedNoorTech(): SalesDb {
  const leads: Lead[] = [
    lead({ id: "L-001", name: "أحمد محمد", company: "شركة الأمل", phone: "0791234567", email: "ahmad@alamal.jo", channel: "whatsapp", status: "qualified", createdAt: day(-4), need: "نظام نقاط بيع", budget: 6000, urgent: true, dealId: "D-009", contacts: [{ id: "CT-001", name: "هبة سمير", role: "المديرة المالية", email: "heba@alamal.jo" }] }),
    lead({ id: "L-002", name: "سارة علي", company: "تك سوليوشنز", phone: "0789876543", email: "sara@techsol.jo", channel: "referral", status: "qualified", createdAt: day(-7), need: "تطبيق موبايل", budget: 12000, dealId: "D-007" }),
    lead({ id: "L-003", name: "خالد يوسف", company: "مؤسسة النور", phone: "0775554444", email: "khaled@alnoor.jo", channel: "email", status: "qualified", createdAt: day(-10), need: "منصة تعليم إلكتروني", budget: 18000, dealId: "D-006" }),
    lead({ id: "L-004", name: "ليلى حسن", company: "مطاعم السلام", phone: "0795551212", email: "", channel: "voice", status: "contacted", createdAt: day(-2), need: "نظام إدارة مطاعم", dealId: "D-001" }),
    lead({ id: "L-005", name: "عمر الخطيب", company: "البناء الحديث", phone: "0788882323", email: "omar@modernbuild.jo", channel: "phone", status: "qualified", createdAt: day(-16), need: "نظام موارد بشرية", budget: 14000, dealId: "D-008" }),
    lead({ id: "L-006", name: "رنا عبدالله", company: "صيدليات الشفاء", phone: "0776663434", email: "rana@shifa.jo", channel: "web", status: "qualified", createdAt: day(-13), need: "نظام نقاط بيع", budget: 8500, dealId: "D-005" }),
    lead({ id: "L-007", name: "يزن قاسم", company: "التوصيل السريع", phone: "", email: "yazan@fastdel.jo", channel: "web", status: "lost", createdAt: day(-26) }),
    lead({ id: "L-008", name: "Dana Haddad", company: "Bright Clinics", phone: "", email: "dana@brightclinics.jo", channel: "email", status: "qualified", createdAt: day(-15), need: "Appointment booking app", budget: 8000, language: "en", dealId: "D-010" }),
    lead({ id: "L-009", kind: "individual", name: "د. سامي العلي", company: "د. سامي العلي", phone: "0795550099", email: "", channel: "referral", status: "new", createdAt: day(-1), need: "موقع عيادة" }),
  ];

  const deals: Deal[] = [
    { id: "D-001", title: "نظام إدارة مطاعم", client: "مطاعم السلام", leadId: "L-004", value: 5000, stage: "new", owner: "سارة علي", expectedClose: day(22), lastActivityAt: at(-2 * DAY) },
    { id: "D-002", title: "تطبيق توصيل", client: "التوصيل السريع", value: 12000, stage: "lost", owner: "أحمد محمد", expectedClose: day(17), closedAt: at(-1 * HOUR), lostReason: "price", lostNote: "اختاروا عرضاً أرخص بـ 30%", lastActivityAt: at(-1 * HOUR) },
    { id: "D-003", title: "موقع شركة", client: "البناء الحديث", value: 3000, stage: "negotiation", owner: "خالد يوسف", expectedClose: day(7), lastActivityAt: at(-12 * DAY) },
    { id: "D-004", title: "نظام ERP", client: "شركة الأمل", value: 25000, stage: "won", owner: "سارة علي", expectedClose: day(-8), closedAt: at(-8 * DAY), customerId: "C-001", lastActivityAt: at(-3 * DAY) },
    { id: "D-005", title: "نظام نقاط بيع", client: "صيدليات الشفاء", leadId: "L-006", value: 8500, stage: "proposal_sent", owner: "أحمد محمد", expectedClose: day(12), lastActivityAt: at(-1 * HOUR) },
    { id: "D-006", title: "منصة تعليم إلكتروني", client: "مؤسسة النور", leadId: "L-003", value: 18000, stage: "negotiation", owner: "خالد يوسف", expectedClose: day(45), lastActivityAt: at(-1 * DAY) },
    { id: "D-007", title: "تطبيق حجوزات", client: "تك سوليوشنز", leadId: "L-002", value: 6500, stage: "qualified", owner: "سارة علي", expectedClose: day(52), lastActivityAt: at(-9 * DAY) },
    { id: "D-008", title: "نظام موارد بشرية", client: "البناء الحديث", leadId: "L-005", value: 14000, stage: "won", owner: "أحمد محمد", expectedClose: day(0), closedAt: at(-2 * HOUR), customerId: "C-002", lastActivityAt: at(-2 * HOUR) },
    { id: "D-009", title: "نظام نقاط بيع", client: "شركة الأمل", leadId: "L-001", value: 4300, stage: "proposal_sent", owner: "سارة علي", expectedClose: day(14), customerId: "C-001", lastActivityAt: at(-6 * DAY) },
    { id: "D-010", title: "Booking app", client: "Bright Clinics", leadId: "L-008", value: 8000, stage: "qualified", owner: "خالد يوسف", expectedClose: day(30), language: "en", lastActivityAt: at(-10 * DAY) },
  ];

  const activities: Activity[] = [
    { id: "AC-001", dealId: "D-001", type: "call", summary: "مكالمة تعريفية: 3 فروع، يحتاجون ربط مع المطبخ", at: at(-2 * DAY), by: "سارة علي" },
    { id: "AC-002", dealId: "D-003", type: "meeting", summary: "اجتماع مراجعة التصميم، طلبوا تخفيض السعر", at: at(-12 * DAY), by: "خالد يوسف" },
    { id: "AC-003", dealId: "D-005", type: "message", summary: "أُرسل عرض السعر QT-004 بالبريد", at: at(-1 * HOUR), by: "أحمد محمد", followUpId: "F-005" },
    { id: "AC-004", dealId: "D-006", type: "meeting", summary: "تحليل متطلبات التوسعة لـ 500 طالب", at: at(-1 * DAY), by: "خالد يوسف", followUpId: "F-004" },
    { id: "AC-005", dealId: "D-007", type: "note", summary: "ينتظرون موافقة مجلس الإدارة على الميزانية", at: at(-9 * DAY), by: "سارة علي" },
    { id: "AC-006", dealId: "D-009", type: "message", summary: "أُرسل عرض السعر QT-001 على واتساب", at: at(-6 * DAY), by: "سارة علي", followUpId: "F-001" },
    { id: "AC-007", dealId: "D-010", type: "call", summary: "Discovery call: wants booking + SMS reminders", at: at(-10 * DAY), by: "خالد يوسف" },
    { id: "AC-008", dealId: "D-002", type: "note", summary: "العميل اعتذر: السعر أعلى من المنافس", at: at(-1 * HOUR), by: "أحمد محمد" },
    { id: "AC-009", dealId: "D-008", type: "call", summary: "تأكيد الموافقة على العرض وتوقيع العقد", at: at(-2 * HOUR), by: "أحمد محمد" },
    { id: "AC-010", dealId: "D-004", type: "call", summary: "مكالمة شكر بعد التوقيع", at: at(-3 * DAY), by: "سارة علي", followUpId: "F-007" },
  ];

  const customers: Customer[] = [
    { id: "C-001", name: "شركة الأمل", fromDealId: "D-004", leadId: "L-001", createdAt: at(-8 * DAY) },
    { id: "C-002", name: "البناء الحديث", fromDealId: "D-008", leadId: "L-005", createdAt: at(-2 * HOUR) },
  ];

  const priceList: PriceItem[] = [
    price("P-001", "ترخيص نظام نقاط بيع", "فرع", 1500, ["نقاط بيع", "pos", "كاشير"]),
    price("P-002", "ربط مع المخزون", "مرة واحدة", 1300, ["مخزون", "inventory", "نقاط بيع"]),
    price("P-003", "تدريب الموظفين", "يوم", 400, ["تدريب", "training", "نقاط بيع", "موارد بشرية"]),
    price("P-004", "تصميم واجهات (UI/UX)", "مشروع", 2200, ["تطبيق", "app", "تصميم", "موقع", "website"]),
    price("P-005", "تطوير تطبيق iOS و Android", "مشروع", 7800, ["تطبيق", "app", "موبايل", "mobile", "حجوزات", "booking", "توصيل"]),
    price("P-006", "موقع شركة تعريفي", "مشروع", 3000, ["موقع", "website", "عيادة"]),
    price("P-007", "منصة تعليم إلكتروني (حتى 500 طالب)", "سنة", 9500, ["تعليم", "منصة", "e-learning"]),
    price("P-008", "استضافة سنوية", "سنة", 1200, ["استضافة", "hosting", "منصة", "موقع", "تطبيق", "app"]),
    price("P-009", "نظام موارد بشرية", "ترخيص", 11000, ["موارد بشرية", "hr"]),
    price("P-010", "وحدة الرواتب", "ترخيص", 3000, ["رواتب", "payroll", "موارد بشرية"]),
    price("P-011", "دعم فني سنوي", "سنة", 2500, ["دعم", "support"]),
    price("P-012", "نظام إدارة مطاعم", "ترخيص", 4500, ["مطاعم", "restaurant"]),
  ];

  const item = (id: string, description: string, quantity: number, unitPrice: number, priceItemId?: string) => ({ id, description, quantity, unitPrice, priceItemId });
  const quotations: Quotation[] = [
    { id: "QT-001", client: "شركة الأمل", leadId: "L-001", dealId: "D-009", date: day(-18), validUntil: day(12), items: [item("i1", "ترخيص نظام نقاط بيع", 2, 1500, "P-001"), item("i2", "تدريب الموظفين", 2, 400, "P-003")], discountPct: 5, taxRate: 0.16, status: "sent" },
    { id: "QT-002", client: "مؤسسة النور", leadId: "L-003", date: day(-16), validUntil: day(14), items: [item("i1", "منصة تعليم إلكتروني", 1, 9500, "P-007"), item("i2", "استضافة سنوية", 1, 1200, "P-008")], discountPct: 0, taxRate: 0.16, status: "accepted" },
    { id: "QT-003", client: "تك سوليوشنز", leadId: "L-002", dealId: "D-007", date: day(-14), validUntil: day(16), items: [item("i1", "تصميم واجهات التطبيق", 1, 2200, "P-004"), item("i2", "تطوير تطبيق iOS و Android", 1, 7800, "P-005")], discountPct: 0, taxRate: 0.16, status: "draft" },
    { id: "QT-004", client: "صيدليات الشفاء", leadId: "L-006", dealId: "D-005", date: day(-9), validUntil: day(21), items: [item("i1", "ترخيص نظام نقاط بيع", 3, 1500, "P-001"), item("i2", "ربط مع المخزون", 1, 1300, "P-002")], discountPct: 8, taxRate: 0.16, status: "sent" },
    { id: "QT-005", client: "التوصيل السريع", dealId: "D-002", date: day(-6), validUntil: day(24), items: [item("i1", "تطوير تطبيق iOS و Android", 1, 7800, "P-005")], discountPct: 0, taxRate: 0.16, status: "rejected" },
    { id: "QT-006", client: "البناء الحديث", leadId: "L-005", dealId: "D-008", date: day(-3), validUntil: day(27), items: [item("i1", "نظام موارد بشرية", 1, 11000, "P-009"), item("i2", "وحدة الرواتب", 1, 3000, "P-010")], discountPct: 0, taxRate: 0.16, status: "invoiced", invoiceRef: "INV-2026-0142" },
    { id: "QT-007", client: "مؤسسة النور", leadId: "L-003", dealId: "D-006", date: day(-1), validUntil: day(29), items: [item("i1", "توسعة المنصة - 500 طالب", 1, 14000), item("i2", "دعم فني سنوي", 1, 2500, "P-011")], discountPct: 15, taxRate: 0.16, status: "pending_approval" },
  ];

  const followUps: FollowUp[] = [
    { id: "F-001", title: "متابعة عرض السعر QT-001", type: "call", dueAt: at(-2 * DAY), done: false, related: { kind: "deal", id: "D-009", label: "نظام نقاط بيع — شركة الأمل" }, owner: "سارة علي", createdBy: "agent" },
    { id: "F-002", title: "إرسال عرض توضيحي للتطبيق", type: "email", dueAt: at(-5 * HOUR), done: false, related: { kind: "lead", id: "L-002", label: "سارة علي" }, owner: "أحمد محمد", createdBy: "human" },
    { id: "F-003", title: "اتصال تعريفي مع ليلى", type: "whatsapp", dueAt: at(3 * HOUR), done: false, related: { kind: "lead", id: "L-004", label: "ليلى حسن" }, owner: "سارة علي", createdBy: "agent" },
    { id: "F-004", title: "اجتماع تحليل متطلبات المنصة", type: "meeting", dueAt: at(5 * HOUR), done: false, related: { kind: "deal", id: "D-006", label: "منصة تعليم إلكتروني" }, owner: "خالد يوسف", createdBy: "human" },
    { id: "F-005", title: "متابعة عرض السعر QT-004", type: "call", dueAt: at(2 * DAY), done: false, related: { kind: "deal", id: "D-005", label: "نظام نقاط بيع — صيدليات الشفاء" }, owner: "أحمد محمد", createdBy: "agent" },
    { id: "F-006", title: "تجهيز عقد نظام الموارد البشرية", type: "task", dueAt: at(4 * DAY), done: false, related: { kind: "deal", id: "D-008", label: "نظام موارد بشرية" }, owner: "أحمد محمد", createdBy: "human" },
    { id: "F-007", title: "مكالمة شكر بعد التوقيع", type: "call", dueAt: at(-3 * DAY), done: true, doneAt: at(-3 * DAY), related: { kind: "deal", id: "D-004", label: "نظام ERP" }, owner: "سارة علي", createdBy: "human" },
  ];

  const approvals: Approval[] = [
    {
      id: "A-001",
      kind: "quotation.send",
      agent: "quotation",
      target: { kind: "quotation", id: "QT-007", label: "QT-007" },
      amount: 16_269,
      reasons: [
        { code: "discountAboveLimit", params: { value: 15, limit: 10 } },
        { code: "totalAboveLimit", params: { value: 16_269, limit: 10_000 } },
      ],
      risk: "high",
      status: "pending",
      createdAt: at(-20 * HOUR),
    },
    {
      id: "A-002",
      kind: "message.send",
      agent: "followUp",
      target: { kind: "deal", id: "D-009", label: "أحمد محمد — شركة الأمل" },
      reasons: [{ code: "externalMessage" }],
      risk: "low",
      status: "pending",
      createdAt: at(-3 * HOUR),
      draft:
        "مرحباً أستاذ أحمد، حابين نتابع معك بخصوص عرض سعر نظام نقاط البيع اللي أرسلناه. إذا عندك أي استفسار أو حابب نرتب زيارة عرض، احكيلنا الوقت المناسب إلك. مع التحية، فريق المبيعات.",
    },
    {
      id: "A-003",
      kind: "quotation.send",
      agent: "quotation",
      target: { kind: "quotation", id: "QT-006", label: "QT-006" },
      amount: 16_240,
      reasons: [{ code: "totalAboveLimit", params: { value: 16_240, limit: 10_000 } }],
      risk: "medium",
      status: "approved",
      createdAt: at(-4 * DAY),
      decidedAt: at(-4 * DAY + 2 * HOUR),
      decidedBy: "مدير المبيعات",
    },
  ];

  const audit: AuditEntry[] = [
    { id: "AU-001", at: at(-30 * DAY), actor: { type: "agent", agent: "forecast" }, autonomy: "rules", action: "forecast.generated", costUsd: 0.002 },
    { id: "AU-002", at: at(-8 * DAY), actor: { type: "human", name: "سارة علي" }, action: "deal.won", target: { kind: "deal", id: "D-004", label: "نظام ERP" } },
    { id: "AU-003", at: at(-4 * DAY), actor: { type: "agent", agent: "quotation" }, autonomy: "ask", action: "quotation.submitted", target: { kind: "quotation", id: "QT-006", label: "QT-006" }, costUsd: 0.021 },
    { id: "AU-004", at: at(-4 * DAY + 2 * HOUR), actor: { type: "human", name: "مدير المبيعات" }, action: "approval.approved", target: { kind: "approval", id: "A-003", label: "QT-006" } },
    { id: "AU-005", at: at(-3 * DAY), actor: { type: "human", name: "أحمد محمد" }, action: "quotation.invoiced", target: { kind: "quotation", id: "QT-006", label: "QT-006" }, note: "INV-2026-0142" },
    { id: "AU-006", at: at(-2 * DAY), actor: { type: "agent", agent: "intake" }, autonomy: "auto", action: "lead.extracted", target: { kind: "lead", id: "L-004", label: "ليلى حسن" }, costUsd: 0.0041 },
    { id: "AU-007", at: at(-2 * DAY + 60_000), actor: { type: "agent", agent: "qualification" }, autonomy: "auto", action: "lead.scored", target: { kind: "lead", id: "L-004", label: "ليلى حسن" }, costUsd: 0.0012 },
    { id: "AU-008", at: at(-2 * DAY + 120_000), actor: { type: "agent", agent: "followUp" }, autonomy: "rules", action: "followUp.scheduled", target: { kind: "followUp", id: "F-003", label: "ليلى حسن" } },
    { id: "AU-009", at: at(-20 * HOUR), actor: { type: "agent", agent: "quotation" }, autonomy: "ask", action: "quotation.submitted", target: { kind: "quotation", id: "QT-007", label: "QT-007" }, costUsd: 0.024 },
    { id: "AU-010", at: at(-3 * HOUR), actor: { type: "agent", agent: "followUp" }, autonomy: "ask", action: "followUp.drafted", target: { kind: "deal", id: "D-009", label: "نظام نقاط بيع" }, note: "A-002", costUsd: 0.0035 },
    { id: "AU-011", at: at(-1 * HOUR), actor: { type: "human", name: "سارة علي" }, action: "quotation.sent", target: { kind: "quotation", id: "QT-004", label: "QT-004" } },
    { id: "AU-012", at: at(-2 * HOUR), actor: { type: "human", name: "أحمد محمد" }, action: "deal.won", target: { kind: "deal", id: "D-008", label: "نظام موارد بشرية" } },
    { id: "AU-013", at: at(-2 * HOUR + 1000), actor: { type: "human", name: "أحمد محمد" }, action: "customer.created", target: { kind: "customer", id: "C-002", label: "البناء الحديث" } },
    { id: "AU-014", at: at(-1 * HOUR), actor: { type: "human", name: "أحمد محمد" }, action: "deal.lost", target: { kind: "deal", id: "D-002", label: "تطبيق توصيل" }, note: "price" },
  ];

  return {
    leads,
    deals,
    activities,
    customers,
    priceList,
    settings: settings(),
    quotations,
    followUps,
    approvals,
    audit,
    // 24 synthetic months (the forecast agent's evaluation set uses the same length).
    revenue: revenueSeries(
      [9800, 10400, 11200, 10900, 11800, 12500, 13900, 12800, 13600, 14100, 15200, 16400, 14200, 15100, 16800, 15900, 17400, 18400, 22100, 19800, 23400, 26500, 31200, 34800],
      [10000, 10000, 11000, 11000, 12000, 12000, 13000, 13000, 14000, 14000, 15000, 16000, 15000, 15000, 16000, 16000, 17000, 18000, 20000, 21000, 22000, 24000, 28000, 36000],
    ),
    agents: defaultAgents(),
    counters: { L: 9, D: 10, QT: 7, F: 7, A: 3, AU: 14, INV: 142, AC: 10, C: 2, P: 12, CT: 1 },
  };
}

function seedSalamTrading(): SalesDb {
  return {
    leads: [
      lead({ id: "L-001", name: "منى الزعبي", company: "مخابز الريف", phone: "0796667788", email: "muna@reef.jo", channel: "phone", status: "qualified", createdAt: day(-3), need: "نظام نقاط بيع", budget: 3500, dealId: "D-001" }),
      lead({ id: "L-002", name: "فادي سليم", company: "مكتب سليم للتأمين", phone: "", email: "fadi@saleem.jo", channel: "email", status: "qualified", createdAt: day(-9), dealId: "D-002" }),
    ],
    deals: [
      { id: "D-001", title: "نظام نقاط بيع", client: "مخابز الريف", leadId: "L-001", value: 3500, stage: "new", owner: "منى الزعبي", expectedClose: day(20), lastActivityAt: at(-3 * DAY) },
      { id: "D-002", title: "موقع تعريفي", client: "مكتب سليم للتأمين", leadId: "L-002", value: 1800, stage: "proposal_sent", owner: "فادي سليم", expectedClose: day(10), lastActivityAt: at(-5 * DAY) },
    ],
    activities: [],
    customers: [],
    priceList: [
      price("P-001", "نظام نقاط بيع", "ترخيص", 3500, ["نقاط بيع", "pos"]),
      price("P-002", "موقع تعريفي", "مشروع", 1800, ["موقع", "website"]),
      price("P-003", "دعم فني سنوي", "سنة", 600, ["دعم", "support"]),
    ],
    settings: settings(),
    quotations: [
      { id: "QT-001", client: "مكتب سليم للتأمين", leadId: "L-002", dealId: "D-002", date: day(-5), validUntil: day(25), items: [{ id: "i1", description: "موقع تعريفي", quantity: 1, unitPrice: 1800, priceItemId: "P-002" }], discountPct: 0, taxRate: 0.16, status: "sent" },
    ],
    followUps: [
      { id: "F-001", title: "متابعة عرض السعر QT-001", type: "call", dueAt: at(1 * DAY), done: false, related: { kind: "deal", id: "D-002", label: "موقع تعريفي" }, owner: "فادي سليم", createdBy: "agent" },
    ],
    approvals: [],
    audit: [{ id: "AU-001", at: at(-5 * DAY), actor: { type: "human", name: "فادي سليم" }, action: "quotation.sent", target: { kind: "quotation", id: "QT-001", label: "QT-001" } }],
    revenue: revenueSeries(
      [3100, 3300, 3200, 3500, 3600, 3400, 3800, 4000, 3900, 4100, 4300, 4400, 4200, 4500, 4100, 4800, 5200, 4900, 5600, 6100, 5800, 6400, 6900, 7200],
      [3000, 3000, 3500, 3500, 3500, 3500, 4000, 4000, 4000, 4000, 4500, 4500, 4500, 4500, 4500, 5000, 5000, 5000, 5500, 6000, 6000, 6500, 7000, 7500],
    ),
    agents: defaultAgents(),
    counters: { L: 2, D: 2, QT: 1, F: 1, A: 0, AU: 1, INV: 0, AC: 0, C: 0, P: 3, CT: 0 },
  };
}

export const seeds: Record<string, () => SalesDb> = {
  "noor-tech": seedNoorTech,
  "salam-trading": seedSalamTrading,
};
