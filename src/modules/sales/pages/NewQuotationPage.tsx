import { FadeIn } from "@/shared/motion";
import { QuotationEditor } from "../components/quotations";
import { isOpenStage } from "../config/status";
import { getCompany, getCustomers, getDeals, getLeads, getPriceList } from "../services";

export async function NewQuotationPage({ leadId, dealId }: { leadId?: string; dealId?: string }) {
  const [leads, deals, priceList, customers, company] = await Promise.all([getLeads(), getDeals(), getPriceList(), getCustomers(), getCompany()]);
  return (
    <FadeIn>
      <QuotationEditor
        leads={leads.filter((l) => l.status !== "lost")}
        deals={deals.filter((d) => isOpenStage(d.stage))}
        priceList={priceList}
        customerNames={customers.map((c) => c.name)}
        taxRate={company.taxRate}
        initialLeadId={leadId}
        initialDealId={dealId}
      />
    </FadeIn>
  );
}
