/** Every URL in the sales module. Use these instead of hard-coding paths. */
export const salesRoutes = {
  root: "/sales",
  dashboard: "/sales/dashboard",
  forecast: "/sales/forecast",
  leads: "/sales/leads",
  pipeline: "/sales/pipeline",
  deal: (id: string) => `/sales/pipeline?deal=${id}`,
  customers: "/sales/customers",
  settings: "/sales/settings",
  quotations: "/sales/quotations",
  newQuotation: "/sales/quotations/new",
  newQuotationForDeal: (dealId: string) => `/sales/quotations/new?deal=${dealId}`,
  quotation: (id: string) => `/sales/quotations/${id}`,
  followUps: "/sales/follow-ups",
  approvals: "/sales/approvals",
  audit: "/sales/audit",
  hrEmployees: "/hr/employees",//سطر جديد لإضافة رابط إدارة الموظفين (HR)
  hrLeaves: "/hr/employees/leaves",//سطر جديد لإضافة رابط إدارة إجازات الموظفين (HR)
} as const;
