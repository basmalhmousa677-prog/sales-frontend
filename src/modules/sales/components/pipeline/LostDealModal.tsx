"use client";

import { ThumbsDown } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button, Modal, SelectField, TextAreaField } from "@/shared/ui";
import { LOST_REASONS } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { DealView, LostReason } from "../../types";

type LostDealModalProps = {
  deal: DealView | null;
  onClose: () => void;
  onConfirm: (deal: DealView, lost: { reason: LostReason; note?: string }) => void;
};

/** "Lost" always needs a reason (department file: "خاسرة مع السبب"). Mount with a key per deal. */
export function LostDealModal({ deal, onClose, onConfirm }: LostDealModalProps) {
  const { t, common } = useSalesI18n();
  const [reason, setReason] = useState<LostReason>("price");
  const [note, setNote] = useState("");
  const d = t.pipeline.lostDialog;
  const needsNote = reason === "other" && !note.trim();
  const formId = useId();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!deal || needsNote) return;
    onConfirm(deal, { reason, note: note.trim() || undefined });
  };

  return (
    <Modal
      open={Boolean(deal)}
      onClose={onClose}
      size="sm"
      icon={<ThumbsDown />}
      tone="danger"
      title={d.title}
      description={d.description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
          <Button type="submit" form={formId} variant="danger" disabled={needsNote}><ThumbsDown />{d.confirm}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        {deal && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
            <span className="min-w-0 truncate font-medium text-slate-800">{deal.title} — {deal.client}</span>
          </div>
        )}
        <SelectField
          label={d.reason}
          value={reason}
          onChange={(e) => setReason(e.target.value as LostReason)}
          options={LOST_REASONS.map((r) => ({ value: r, label: t.status.lostReason[r] }))}
        />
        <TextAreaField
          label={d.note}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={d.notePlaceholder}
          rows={2}
          required={reason === "other"}
        />
      </form>
    </Modal>
  );
}
