import type { Metadata } from "next";
import { SalesShell } from "@/modules/sales/components/layout/SalesShell";
import { getNavCounts } from "@/modules/sales/services";
import { companySummaries } from "@/shared/tenant/config";
import { getCurrentCompany } from "@/shared/tenant/server";

export const metadata: Metadata = {
  title: { default: "Sales", template: "%s | Sales - Nawah" },
};

export default async function SalesLayout({ children }: { children: React.ReactNode }) {
  const [company, counts] = await Promise.all([getCurrentCompany(), getNavCounts()]);
  return (
    <SalesShell tenant={{ companies: companySummaries, currentCompanyId: company.id }} features={company.features} counts={counts}>
      {children}
    </SalesShell>
  );
}
