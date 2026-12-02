import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { getI18n } from "@/shared/i18n/server";
import { hasFeature } from "@/shared/tenant/config";
import { getCurrentCompany } from "@/shared/tenant/server";
import { Card, EmptyState } from "@/shared/ui";

/** Renders children only if the current company has the feature enabled. */
export async function FeatureGate({ feature, children }: { feature: string; children: ReactNode }) {
  const [company, { common }] = await Promise.all([getCurrentCompany(), getI18n()]);
  if (hasFeature(company, feature)) return <>{children}</>;
  return (
    <Card>
      <EmptyState icon={<Lock />} title={common.featureDisabledTitle} description={common.featureDisabledDescription} />
    </Card>
  );
}
