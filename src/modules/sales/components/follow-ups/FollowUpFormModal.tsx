"use client";

import { CalendarPlus } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button, Modal, SelectField, TextAreaField, TextField } from "@/shared/ui";
import { createFollowUp } from "../../actions";
import { useSalesI18n } from "../../i18n/client";
import type { FollowUpType, Ref } from "../../types";
import { useActionRunner } from "../shared/useActionRunner";

const TYPES: FollowUpType[] = ["call", "whatsapp", "email", "meeting", "task"];

/** "YYYY-MM-DDTHH:mm" in local time, for <input type="datetime-local">. */
function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

type FollowUpFormModalProps = {
  open: boolean;
  onClose: () => void;
  relatedOptions: Ref[];
  defaultRelated?: Ref;
};

export function FollowUpFormModal({ open, onClose, relatedOptions, defaultRelated }: FollowUpFormModalProps) {
  const { t, common } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const formId = useId();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<FollowUpType>("call");
  const [dueAt, setDueAt] = useState(() => toLocalInput(new Date(Date.now() + 24 * 3_600_000)));
  const [relatedKey, setRelatedKey] = useState(defaultRelated ? `${defaultRelated.kind}:${defaultRelated.id}` : "");
  const [notes, setNotes] = useState("");

  const options = defaultRelated && !relatedOptions.some((r) => r.id === defaultRelated.id && r.kind === defaultRelated.kind)
    ? [defaultRelated, ...relatedOptions]
    : relatedOptions;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const related = options.find((r) => `${r.kind}:${r.id}` === relatedKey);
    run(() => createFollowUp({ title, type, dueAt: new Date(dueAt).toISOString(), related, notes: notes || undefined }), {
      success: t.followUps.toast.created,
      onSuccess: () => {
        setTitle("");
        setNotes("");
        onClose();
      },
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={<CalendarPlus />}
      tone="violet"
      title={t.followUps.new}
      description={t.followUps.formDescription}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
          <Button type="submit" form={formId} disabled={pending}>{t.followUps.form.create}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <TextField label={t.followUps.form.title} value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label={t.followUps.form.type}
            value={type}
            onChange={(e) => setType(e.target.value as FollowUpType)}
            options={TYPES.map((value) => ({ value, label: t.status.followUpType[value] }))}
          />
          <TextField label={t.followUps.form.dueAt} type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} required />
        </div>
        <SelectField
          label={t.followUps.form.related}
          value={relatedKey}
          onChange={(e) => setRelatedKey(e.target.value)}
          options={[{ value: "", label: t.followUps.form.none }, ...options.map((r) => ({ value: `${r.kind}:${r.id}`, label: r.label }))]}
        />
        <TextAreaField label={t.followUps.form.notes} value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </form>
    </Modal>
  );
}
