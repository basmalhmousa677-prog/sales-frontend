"use client";

import { Badge } from "@/shared/ui";
import { autonomyTone, dealStageTone, gradeTone, leadStatusTone, quotationStatusTone, riskTone } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { Autonomy, DealStage, LeadScore, LeadStatus, QuotationStatus, Risk } from "../../types";

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const { t } = useSalesI18n();
  return <Badge tone={leadStatusTone[status]} dot>{t.status.lead[status]}</Badge>;
}

export function DealStageBadge({ stage }: { stage: DealStage }) {
  const { t } = useSalesI18n();
  return <Badge tone={dealStageTone[stage]} dot>{t.status.stage[stage]}</Badge>;
}

export function QuotationStatusBadge({ status }: { status: QuotationStatus }) {
  const { t } = useSalesI18n();
  return <Badge tone={quotationStatusTone[status]} dot>{t.status.quotation[status]}</Badge>;
}

export function ScoreBadge({ score }: { score?: LeadScore }) {
  const { t } = useSalesI18n();
  if (!score) return <span className="text-slate-300">—</span>;
  return (
    <Badge tone={gradeTone[score.grade]}>
      <span className="tabular-nums">{score.value}</span>
      <span className="opacity-60">•</span>
      {t.status.grade[score.grade]}
    </Badge>
  );
}

export function AutonomyBadge({ autonomy }: { autonomy: Autonomy }) {
  const { t } = useSalesI18n();
  return <Badge tone={autonomyTone[autonomy]}>{t.status.autonomy[autonomy]}</Badge>;
}

export function RiskBadge({ risk }: { risk: Risk }) {
  const { t } = useSalesI18n();
  return <Badge tone={riskTone[risk]} dot>{t.approvals.risk}: {t.status.risk[risk]}</Badge>;
}
