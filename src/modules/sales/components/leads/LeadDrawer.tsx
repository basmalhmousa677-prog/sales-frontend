"use client";

import { Building2, CalendarPlus, CircleCheck, FileText, Handshake, Mail, Pencil, Phone, Plus, Sparkles, UserRound } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { Avatar, Button, Drawer, ProgressBar, RelativeTime, TextField, buttonStyles } from "@/shared/ui";
import { addLeadContact, convertLeadToDeal } from "../../actions";
import { salesRoutes } from "../../config/routes";
import { gradeTone } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import { describeQualification } from "../../lib/describe";
import type { FollowUp, Lead } from "../../types";
import { channelIcon, followUpIcon } from "../shared/icons";
import { LeadStatusBadge, ScoreBadge } from "../shared/StatusBadges";
import { useActionRunner } from "../shared/useActionRunner";

type LeadDrawerProps = {
  lead: Lead | null;
  followUps: FollowUp[];
  onClose: () => void;
  onEdit: (lead: Lead) => void;
  onAddFollowUp: (lead: Lead) => void;
};

export function LeadDrawer({ lead, followUps, onClose, onEdit, onAddFollowUp }: LeadDrawerProps) {
  const { t } = useSalesI18n();
  return (
    <Drawer
      open={Boolean(lead)}
      onClose={onClose}
      title={lead?.name}
      description={
        lead && (
          <span className="inline-flex items-center gap-1.5">
            {lead.kind === "individual" ? <UserRound className="size-3.5" /> : <Building2 className="size-3.5" />}
            {lead.kind === "individual" ? t.status.leadKind.individual : lead.company}
          </span>
        )
      }
      footer={
        lead && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => onEdit(lead)}><Pencil />{t.leads.editLead}</Button>
            <Button variant="secondary" onClick={() => onAddFollowUp(lead)}><CalendarPlus />{t.leads.details.addFollowUp}</Button>
            <Link href={`${salesRoutes.newQuotation}?lead=${lead.id}`} className={buttonStyles({ variant: "secondary" })}>
              <FileText />{t.leads.details.newQuotation}
            </Link>
          </div>
        )
      }
    >
      {lead && <LeadDetails key={lead.id} lead={lead} followUps={followUps.filter((f) => f.related?.kind === "lead" && f.related.id === lead.id)} />}
    </Drawer>
  );
}

function LeadDetails({ lead, followUps }: { lead: Lead; followUps: FollowUp[] }) {
  const { t, fmt } = useSalesI18n();
  const ChannelIcon = channelIcon[lead.channel];
  const d = t.leads.details;

  return (
    <div className="space-y-6">
      <section className="flex items-center gap-3">
        <Avatar name={lead.name} />
        <div className="flex flex-wrap items-center gap-2">
          <LeadStatusBadge status={lead.status} />
          <ScoreBadge score={lead.score} />
          <span className="inline-flex items-center gap-1 text-xs text-slate-500"><ChannelIcon className="size-3.5" />{d.source}: {t.status.channel[lead.channel]}</span>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">{d.primaryContact}</h3>
        <dl className="grid gap-2 rounded-xl bg-slate-50 p-3 text-sm">
          {lead.phone && <Row icon={<Phone />} value={<span dir="ltr">{lead.phone}</span>} />}
          {lead.email && <Row icon={<Mail />} value={<span dir="ltr">{lead.email}</span>} />}
          {lead.need && <Row icon={<Sparkles />} value={lead.need} />}
          {lead.budget ? <Row icon={<Handshake />} value={fmt.money(lead.budget)} /> : null}
        </dl>
        {lead.notes && <p className="text-sm text-slate-600">{lead.notes}</p>}
      </section>

      {lead.score && (
        <section className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{d.qualification}</h3>
            <p className="text-xs text-slate-500">{d.qualificationHint}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold tabular-nums text-slate-900">{lead.score.value}</span>
            <ProgressBar value={lead.score.value} tone={gradeTone[lead.score.grade]} className="flex-1" label={d.qualification} />
          </div>
          <ul className="space-y-1.5 text-sm">
            {lead.score.reasons.map((reason) => (
              <li key={reason.code} className="flex items-center gap-2 text-slate-600">
                <CircleCheck className={cn("size-4 shrink-0", ["missingContact", "vague"].includes(reason.code) ? "text-rose-400" : "text-emerald-500")} />
                {describeQualification(t, fmt, reason)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <ContactsSection lead={lead} />

      <ConvertSection lead={lead} />

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">{d.followUps}</h3>
        {followUps.length === 0 ? (
          <p className="text-sm text-slate-500">{d.noFollowUps}</p>
        ) : (
          <ul className="space-y-2">
            {followUps.map((f) => {
              const Icon = followUpIcon[f.type];
              return (
                <li key={f.id} className={cn("flex items-center gap-2.5 rounded-lg border border-slate-100 p-2.5 text-sm", f.done && "opacity-60")}>
                  <Icon className="size-4 text-slate-400" />
                  <span className={cn("flex-1", f.done && "line-through")}>{f.title}</span>
                  <RelativeTime iso={f.dueAt} className="text-xs text-slate-500" />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function Row({ icon, value }: { icon: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-slate-700 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-slate-400">
      {icon}
      <dd>{value}</dd>
    </div>
  );
}

function ContactsSection({ lead }: { lead: Lead }) {
  const { t, common } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", role: "", phone: "", email: "" });
  const d = t.leads.details;
  const contacts = lead.contacts ?? [];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(() => addLeadContact(lead.id, form), {
      success: t.leads.toast.contactAdded,
      onSuccess: () => {
        setForm({ name: "", role: "", phone: "", email: "" });
        setOpen(false);
      },
    });
  };

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">{d.contacts}</h3>
        {!open && <Button variant="ghost" size="sm" onClick={() => setOpen(true)}><Plus />{d.addContact}</Button>}
      </div>
      {contacts.length === 0 && !open && <p className="text-sm text-slate-500">{d.noContacts}</p>}
      <ul className="space-y-2">
        {contacts.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2.5 text-sm">
            <Avatar name={c.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-slate-900">{c.name}{c.role && <span className="font-normal text-slate-500"> — {c.role}</span>}</p>
              <p className="truncate text-xs text-slate-500" dir="ltr">{[c.phone, c.email].filter(Boolean).join(" · ")}</p>
            </div>
          </li>
        ))}
      </ul>
      {open && (
        <form onSubmit={submit} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
          <TextField label={d.contactName} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <TextField label={d.contactRole} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          <TextField label={t.leads.form.phone} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} dir="ltr" />
          <TextField label={t.leads.form.email} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} dir="ltr" />
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={pending || (!form.phone.trim() && !form.email.trim())} className="flex-1">{d.saveContact}</Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>{common.cancel}</Button>
          </div>
        </form>
      )}
    </section>
  );
}

function ConvertSection({ lead }: { lead: Lead }) {
  const { t } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(lead.need ?? "");
  const [value, setValue] = useState(lead.budget ? String(lead.budget) : "");
  const d = t.leads.details;

  if (lead.dealId) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
        <span className="inline-flex items-center gap-2"><Handshake className="size-4" />{d.hasDeal}</span>
        <Link href={salesRoutes.deal(lead.dealId)} className="font-medium underline-offset-2 hover:underline">{d.viewDeal}</Link>
      </div>
    );
  }
  if (lead.status === "lost") return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(() => convertLeadToDeal(lead.id, title, Number(value)), { success: t.leads.toast.converted, onSuccess: () => setOpen(false) });
  };

  return open ? (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-primary-100 bg-primary-50/40 p-3">
      <TextField label={d.convertTitle} value={title} onChange={(e) => setTitle(e.target.value)} required />
      <TextField label={d.convertValue} type="number" min={1} value={value} onChange={(e) => setValue(e.target.value)} required />
      <Button type="submit" disabled={pending} className="w-full"><Handshake />{d.convertConfirm}</Button>
    </form>
  ) : (
    <Button onClick={() => setOpen(true)} className="w-full"><Handshake />{d.convert}</Button>
  );
}
