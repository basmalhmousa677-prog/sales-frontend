import { notFound } from "next/navigation";
import { FadeIn } from "@/shared/motion";
import { QuotationDetail } from "../components/quotations";
import { getQuotation } from "../services";

export async function QuotationDetailPage({ id }: { id: string }) {
  const result = await getQuotation(id);
  if (!result) notFound();
  return (
    <FadeIn>
      <QuotationDetail quotation={result.quotation} companyName={result.company.name} />
    </FadeIn>
  );
}
