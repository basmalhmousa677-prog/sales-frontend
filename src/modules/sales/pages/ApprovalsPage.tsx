import { FadeIn } from "@/shared/motion";
import { ApprovalsView } from "../components/approvals";
import { FeatureGate } from "../components/shared/FeatureGate";
import { getApprovals } from "../services";

export async function ApprovalsPage() {
  const approvals = await getApprovals();
  return (
    <FeatureGate feature="sales.approvals">
      <FadeIn>
        <ApprovalsView approvals={approvals} />
      </FadeIn>
    </FeatureGate>
  );
}
