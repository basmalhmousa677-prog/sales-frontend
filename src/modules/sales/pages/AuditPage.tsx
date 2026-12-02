import { FadeIn } from "@/shared/motion";
import { AuditView } from "../components/audit";
import { FeatureGate } from "../components/shared/FeatureGate";
import { getAgents, getAuditLog } from "../services";

export async function AuditPage() {
  const [agents, entries] = await Promise.all([getAgents(), getAuditLog()]);
  return (
    <FeatureGate feature="sales.audit">
      <FadeIn>
        <AuditView agents={agents} entries={entries} />
      </FadeIn>
    </FeatureGate>
  );
}
