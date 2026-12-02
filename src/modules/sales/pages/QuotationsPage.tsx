import { FadeIn } from "@/shared/motion";
import { QuotationsView } from "../components/quotations";
import { getQuotations } from "../services";

export async function QuotationsPage() {
  const quotations = await getQuotations();
  return (
    <FadeIn>
      <QuotationsView quotations={quotations} />
    </FadeIn>
  );
}
