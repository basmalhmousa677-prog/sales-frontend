"use client";

import { Pencil, UserPlus } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button, FormSection, Modal, SegmentedControl, SelectField, TextAreaField, TextField } from "@/shared/ui";
import { saveLead } from "../../actions";
import { useSalesI18n } from "../../i18n/client";
import type { Channel, ClientLanguage, Lead, LeadInput, LeadKind, LeadStatus } from "../../types";
import { useActionRunner } from "../shared/useActionRunner";

const CHANNELS: Channel[] = ["whatsapp", "phone", "email", "voice", "web", "referral"];
const STATUSES: LeadStatus[] = ["new", "contacted", "qualified", "lost"];

const emptyLead: LeadInput = { kind: "company", name: "", company: "", phone: "", email: "", channel: "whatsapp", status: "new", need: "", notes: "", language: "ar" };

type LeadFormModalProps = { open: boolean; onClose: () => void; lead?: Lead };

/** Create (no `lead`) or edit (with `lead`). Mount with a `key` so the form resets per lead. */
export function LeadFormModal({ open, onClose, lead }: LeadFormModalProps) {
  const { t, common } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const [form, setForm] = useState<LeadInput>(() => (lead ? { ...emptyLead, ...lead } : emptyLead));
  const [budget, setBudget] = useState(lead?.budget ? String(lead.budget) : "");
  const [touched, setTouched] = useState(false);
  const formId = useId();

  const set = <K extends keyof LeadInput>(key: K, value: LeadInput[K]) => setForm((current) => ({ ...current, [key]: value }));
  const missingContact = touched && !form.phone.trim() && !form.email.trim();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!form.phone.trim() && !form.email.trim()) return;
    const input: LeadInput = { ...form, budget: budget ? Number(budget) : undefined };
    run(() => saveLead(input, lead?.id), {
      success: lead ? t.leads.toast.updated : t.leads.toast.created,
      onSuccess: onClose,
    });
  };

  const f = t.leads.form;
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      icon={lead ? <Pencil /> : <UserPlus />}
      title={lead ? t.leads.editLead : t.leads.newLead}
      description={lead ? f.editDescription : f.newDescription}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
          <Button type="submit" form={formId} disabled={pending}>{lead ? f.save : f.create}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-6">
        <FormSection title={f.sections.basics}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-slate-700">{f.kind}</span>
              <SegmentedControl
                value={form.kind ?? "company"}
                onChange={(kind: LeadKind) => set("kind", kind)}
                options={(["company", "individual"] as const).map((k) => ({ value: k, label: t.status.leadKind[k] }))}
                className="flex w-full [&>button]:flex-1"
              />
            </div>
            <SelectField
              label={f.language}
              value={form.language ?? "ar"}
              onChange={(e) => set("language", e.target.value as ClientLanguage)}
              options={(["ar", "en"] as const).map((l) => ({ value: l, label: f.languages[l] }))}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={f.name} value={form.name} onChange={(e) => set("name", e.target.value)} required autoFocus className={form.kind === "individual" ? "sm:col-span-2" : undefined} />
            {form.kind !== "individual" && <TextField label={f.company} value={form.company} onChange={(e) => set("company", e.target.value)} required />}
          </div>
        </FormSection>

        <FormSection title={f.sections.contact}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={f.phone} value={form.phone} onChange={(e) => set("phone", e.target.value)} dir="ltr" inputMode="tel" placeholder="07XXXXXXXX" error={missingContact ? f.contactHint : undefined} />
            <TextField label={f.email} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} dir="ltr" placeholder="name@company.jo" />
          </div>
          {!missingContact && <p className="-mt-2 text-xs text-slate-500">{f.contactHint}</p>}
          <SelectField label={f.channel} value={form.channel} onChange={(e) => set("channel", e.target.value as Channel)} options={CHANNELS.map((c) => ({ value: c, label: t.status.channel[c] }))} />
        </FormSection>

        <FormSection title={f.sections.opportunity}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label={f.need} value={form.need ?? ""} onChange={(e) => set("need", e.target.value)} className="sm:col-span-2" />
            <TextField label={f.budget} type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} />
            <SelectField label={f.status} value={form.status} onChange={(e) => set("status", e.target.value as LeadStatus)} options={STATUSES.map((s) => ({ value: s, label: t.status.lead[s] }))} />
          </div>
          <TextAreaField label={f.notes} value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={3} />
        </FormSection>
      </form>
    </Modal>
  );
}
