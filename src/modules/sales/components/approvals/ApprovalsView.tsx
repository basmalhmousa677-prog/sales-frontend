"use client";

import { Check, ShieldCheck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Badge, Button, Card, EmptyState, IconTile, PageHeader, RelativeTime, SegmentedControl, inputStyles } from "@/shared/ui";
import { cn } from "@/shared/lib/cn";
import { decideApproval } from "../../actions";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import { describePolicy } from "../../lib/describe";
import type { Approval } from "../../types";
import { agentIcon } from "../shared/icons";
import { RiskBadge } from "../shared/StatusBadges";
import { useActionRunner } from "../shared/useActionRunner";

type Tab = "pending" | "history";

export function ApprovalsView({ approvals }: { approvals: Approval[] }) {
  const { t } = useSalesI18n();
  const [tab, setTab] = useState<Tab>("pending");
  const pending = approvals.filter((a) => a.status === "pending");
  const history = approvals.filter((a) => a.status !== "pending");
  const list = tab === "pending" ? pending : history;

  return (
    <div className="space-y-6">
      <PageHeader title={t.approvals.title} description={t.approvals.description} />
      <p className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-2.5 text-sm font-medium text-amber-900">
        <ShieldCheck className="size-4" />{t.approvals.rule}
      </p>
      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={[
          { value: "pending", label: t.approvals.tabs.pending, count: pending.length },
          { value: "history", label: t.approvals.tabs.history, count: history.length },
        ]}
      />
      <div className="space-y-4">
        <AnimatePresence initial={false} mode="popLayout">
          {list.map((approval) => (
            <motion.div key={approval.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40 }}>
              <ApprovalCard approval={approval} />
            </motion.div>
          ))}
        </AnimatePresence>
        {list.length === 0 && (
          <Card>
            <EmptyState icon={<ShieldCheck />} title={tab === "pending" ? t.approvals.empty : t.approvals.historyEmpty} description={tab === "pending" ? t.approvals.emptyDescription : undefined} />
          </Card>
        )}
      </div>
    </div>
  );
}

function ApprovalCard({ approval }: { approval: Approval }) {
  const { t, fmt } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState(approval.draft ?? "");
  const Icon = agentIcon[approval.agent];
  const a = t.approvals;
  const targetHref =
    approval.target.kind === "quotation" ? salesRoutes.quotation(approval.target.id) : approval.target.kind === "deal" ? salesRoutes.deal(approval.target.id) : salesRoutes.leads;
  const editable = approval.status === "pending" && approval.kind === "message.send";

  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="flex flex-1 gap-4">
          <IconTile icon={<Icon />} tone="warning" />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-slate-900">{a.kind[approval.kind](approval.target.label)}</h2>
              <RiskBadge risk={approval.risk} />
              {approval.status !== "pending" && (
                <Badge tone={approval.status === "approved" ? "success" : "danger"}>{a.status[approval.status]}</Badge>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {a.requestedBy} {t.agents[approval.agent].name} • <RelativeTime iso={approval.createdAt} /> •{" "}
              <Link href={targetHref} className="font-medium text-primary-600 hover:underline" dir="ltr">{approval.target.id}</Link>
            </p>

            {approval.amount !== undefined && (
              <p className="text-sm">
                <span className="text-slate-500">{a.amount}: </span>
                <bdi className="font-bold tabular-nums text-slate-900">{fmt.money(approval.amount, 3)}</bdi>
              </p>
            )}

            <div>
              <p className="mb-1 text-xs font-semibold text-slate-700">{a.why}</p>
              <ul className="list-disc space-y-0.5 ps-5 text-sm text-slate-600">
                {approval.reasons.map((reason) => <li key={reason.code}>{describePolicy(t, fmt, reason)}</li>)}
              </ul>
            </div>

            {approval.draft && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="mb-1 text-xs font-semibold text-slate-700">{editable ? a.editDraft : a.draft}</p>
                {editable ? (
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    aria-label={a.editDraft}
                    rows={5}
                    dir="auto"
                    className={cn(inputStyles, "bg-white py-2 text-sm leading-relaxed")}
                  />
                ) : (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700" dir="auto">{approval.draft}</p>
                )}
              </div>
            )}

            {approval.status !== "pending" && approval.decidedBy && approval.decidedAt && (
              <p className="text-xs text-slate-500">
                {a.decided(approval.decidedBy, fmt.dateTime(approval.decidedAt))}
                {approval.note && <> — “{approval.note}”</>}
              </p>
            )}
          </div>
        </div>

        {approval.status === "pending" && (
          <div className="flex w-full flex-col gap-2 lg:w-64">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={a.notePlaceholder}
              aria-label={a.notePlaceholder}
              rows={2}
              className={cn(inputStyles, "py-2 text-sm")}
            />
            <div className="flex gap-2">
              <Button
                className="flex-1"
                disabled={pending}
                onClick={() => run(() => decideApproval(approval.id, "approved", note, editable ? draft : undefined), { success: a.toast.approved })}
                data-testid={`approve-${approval.id}`}
              >
                <Check />{a.approve}
              </Button>
              <Button
                variant="secondary"
                className="flex-1 hover:border-rose-300 hover:text-rose-600"
                disabled={pending}
                onClick={() => run(() => decideApproval(approval.id, "rejected", note), { success: a.toast.rejected })}
              >
                <X />{a.reject}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
