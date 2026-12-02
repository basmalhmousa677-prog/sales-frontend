import { FadeIn } from "@/shared/motion";
import { hasFeature } from "@/shared/tenant/config";
import { getCurrentCompany } from "@/shared/tenant/server";
import { LeadsView } from "../components/leads";
import { getFollowUps, getLeads } from "../services";

export async function LeadsPage() {
  const [leads, followUps, company] = await Promise.all([getLeads(), getFollowUps(), getCurrentCompany()]);
  return (
    <FadeIn>
      {/* Smart intake is a paid feature: the button only shows for companies that have it. */}
      <LeadsView leads={leads} followUps={followUps} canIntake={hasFeature(company, "sales.aiIntake")} />
    </FadeIn>
  );
}
