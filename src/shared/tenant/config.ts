import type { Localized } from "@/shared/i18n/config";

/**
 * Multi-tenant core. Every company has its own data and its own enabled features.
 * On the real backend, separation is enforced by PostgreSQL row-level security;
 * here the mock DB is keyed by company id.
 */

export type Company = {
  id: string;
  name: Localized;
  currency: string;
  /** Jordan general sales tax. Rules are dated + sourced; confirm with an accountant before production. */
  taxRate: number;
  /** Enabled feature keys, e.g. "sales.aiIntake". */
  features: string[];
};

export const COMPANY_COOKIE = "nawah-company";

export const companies: Company[] = [
  {
    id: "noor-tech",
    name: { ar: "نور للتقنية", en: "Noor Tech" },
    currency: "JOD",
    taxRate: 0.16,
    features: ["sales", "sales.forecast", "sales.aiIntake", "sales.approvals", "sales.audit"],
  },
  {
    id: "salam-trading",
    name: { ar: "السلام التجارية", en: "Al-Salam Trading" },
    currency: "JOD",
    taxRate: 0.16,
    // A smaller plan: no AI intake and no forecasting.
    features: ["sales", "sales.approvals", "sales.audit"],
  },
];

export const DEFAULT_COMPANY_ID = companies[0].id;

export function findCompany(id: string | undefined) {
  return companies.find((company) => company.id === id) ?? companies[0];
}

export function hasFeature(company: Company, feature: string) {
  return company.features.includes(feature);
}

/** Lightweight company info safe to send to the client. */
export type CompanySummary = Pick<Company, "id" | "name">;
export const companySummaries: CompanySummary[] = companies.map(({ id, name }) => ({ id, name }));

/**
 * The signed-in user (mock until auth exists). Records store the name in the
 * company's data language, so the audit trail doesn't change with the UI language.
 */
export const sessionUser = { id: "u-001", name: "مدير المبيعات" };
