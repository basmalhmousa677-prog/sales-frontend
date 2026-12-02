"use client";

import { ArrowRight, Check, CircleCheck, CircleX, Loader2, Mic, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState, useTransition, type FormEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { EASE_OUT } from "@/shared/motion";
import { Badge, Button, FormSection, Modal, ProgressBar, SegmentedControl, TextAreaField, TextField, useToast } from "@/shared/ui";
import { confirmIntake, runIntake } from "../../actions";
import { gradeTone } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import { describeQualification } from "../../lib/describe";
import type { Channel, IntakeResult, LeadInput } from "../../types";
import { channelIcon } from "../shared/icons";
import { ScoreBadge } from "../shared/StatusBadges";
import { useActionRunner } from "../shared/useActionRunner";

const INPUT_CHANNELS: Channel[] = ["whatsapp", "email", "voice"];
type FieldKey = "name" | "company" | "phone" | "email" | "need";
const FIELD_KEYS: FieldKey[] = ["name", "company", "phone", "email", "need"];

type IntakeModalProps = {
  open: boolean;
  onClose: () => void;
  /** Called with the new lead's id once the user confirms. */
  onCreated: (leadId: string) => void;
};

/**
 * Smart intake in two steps: paste the client's message → review what the agent
 * extracted and confirm. Nothing is saved before the confirm button (agent suggests, human decides).
 * Mount with a new `key` per opening so every run starts clean.
 */
export function IntakeModal({ open, onClose, onCreated }: IntakeModalProps) {
  const { t, common } = useSalesI18n();
  const toast = useToast();
  const i = t.intake;
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [text, setText] = useState("");
  const [result, setResult] = useState<IntakeResult | null>(null);
  const [extracting, startExtract] = useTransition();
  const messageFormId = useId();
  const reviewFormId = useId();

  const extract = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    startExtract(async () => {
      const response = await runIntake(text, channel);
      if (!response.ok) toast({ title: t.errors[response.error], tone: "error" });
      else setResult(response.data);
    });
  };

  const step = result ? 2 : 1;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      tone="violet"
      icon={<Sparkles />}
      title={i.title}
      description={i.description}
      footer={
        result ? (
          <ReviewFooter formId={reviewFormId} onBack={() => setResult(null)} />
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
            <Button type="submit" form={messageFormId} disabled={extracting || !text.trim()}>
              {extracting ? <Loader2 className="animate-spin" /> : <Wand2 />}
              {i.extract}
            </Button>
          </>
        )
      }
    >
      <div className="space-y-5">
        <Steps current={step} />

        <AnimatePresence mode="wait" initial={false}>
          {result ? (
            <motion.div key="review" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }} transition={{ duration: 0.25, ease: EASE_OUT }}>
              <ReviewStep formId={reviewFormId} result={result} onCreated={onCreated} />
            </motion.div>
          ) : (
            <motion.form
              key="message"
              id={messageFormId}
              onSubmit={extract}
              className="space-y-5"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
            >
              <p className="flex items-center gap-2 rounded-xl border border-violet-100 bg-violet-50/70 px-3.5 py-2.5 text-xs text-violet-800">
                <ShieldCheck className="size-4 shrink-0" />
                {i.principle}
              </p>

              <FormSection title={i.channelLabel}>
                <SegmentedControl
                  value={channel}
                  onChange={setChannel}
                  options={INPUT_CHANNELS.map((c) => ({ value: c, label: t.status.channel[c] }))}
                  className="w-full [&>button]:flex-1 [&>button>span]:justify-center"
                />
                {channel === "voice" && (
                  <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                    <Mic className="mt-0.5 size-4 shrink-0" />{i.voice}
                  </p>
                )}
              </FormSection>

              <FormSection title={i.message}>
                <TextAreaField
                  label={i.message}
                  className="[&_label]:sr-only"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={i.placeholder}
                  rows={6}
                  autoFocus
                  data-testid="intake-text"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">{i.samples}</span>
                  {i.sampleTexts.map((sample) => {
                    const Icon = channelIcon[sample.channel];
                    return (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => { setText(sample.text); setChannel(sample.channel); }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
                      >
                        <Icon className="size-3.5" />
                        {sample.label}
                      </button>
                    );
                  })}
                </div>
              </FormSection>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  );
}

function Steps({ current }: { current: 1 | 2 }) {
  const { t } = useSalesI18n();
  const labels = [t.intake.steps.message, t.intake.steps.review];
  return (
    <ol className="flex items-center gap-2">
      {labels.map((label, index) => {
        const n = index + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                done && "bg-emerald-500 text-white",
                active && "bg-primary-600 text-white",
                !done && !active && "bg-slate-100 text-slate-400",
              )}
            >
              {done ? <Check className="size-3.5" /> : n}
            </span>
            <span className={cn("text-sm font-medium", active ? "text-slate-900" : "text-slate-400")}>{label}</span>
            {n < labels.length && <span className={cn("h-px flex-1 transition-colors", done ? "bg-emerald-300" : "bg-slate-200")} />}
          </li>
        );
      })}
    </ol>
  );
}

function ReviewFooter({ formId, onBack }: { formId: string; onBack: () => void }) {
  const { t } = useSalesI18n();
  return (
    <>
      <Button variant="ghost" onClick={onBack}>
        <ArrowRight className="ltr:rotate-180" />{t.intake.back}
      </Button>
      <Button type="submit" form={formId} data-testid="intake-confirm"><CircleCheck />{t.intake.confirm}</Button>
    </>
  );
}

function ReviewStep({ formId, result, onCreated }: { formId: string; result: IntakeResult; onCreated: (leadId: string) => void }) {
  const { t, fmt } = useSalesI18n();
  const { run } = useActionRunner();
  const i = t.intake;
  const f = t.leads.form;
  const [values, setValues] = useState<Record<FieldKey, string>>(() =>
    Object.fromEntries(FIELD_KEYS.map((key) => [key, result.fields[key].value])) as Record<FieldKey, string>,
  );
  const [budget, setBudget] = useState(result.fields.budget.value ? String(result.fields.budget.value) : "");
  const labels: Record<FieldKey, string> = { name: f.name, company: f.company, phone: f.phone, email: f.email, need: f.need };
  const ChannelIcon = channelIcon[result.channel];

  const confirm = (event: FormEvent) => {
    event.preventDefault();
    const input: LeadInput = { ...values, channel: result.channel, status: "new", budget: budget ? Number(budget) : undefined };
    run(() => confirmIntake(input, result.score), { success: i.created, onSuccess: (data) => onCreated(data.id) });
  };

  return (
    <form id={formId} onSubmit={confirm} className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Badge tone="violet"><Sparkles className="size-3" />{i.resultTitle}</Badge>
        <span className="inline-flex items-center gap-1"><ChannelIcon className="size-3.5" />{t.status.channel[result.channel]}</span>
        <span className="text-slate-300">•</span>
        <span>{t.status.model[result.model]}</span>
        <span className="text-slate-300">•</span>
        <bdi>{i.cost(`$${result.costUsd.toFixed(4)}`)}</bdi>
      </div>

      <FormSection title={i.extracted}>
        <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
          {FIELD_KEYS.map((key) => (
            <div key={key} className={cn("space-y-1", key === "need" && "sm:col-span-2")}>
              <TextField
                label={labels[key]}
                value={values[key]}
                placeholder={i.notFound}
                dir={key === "phone" || key === "email" ? "ltr" : undefined}
                required={key === "name"}
                onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
                data-testid={`intake-${key}`}
              />
              <Confidence value={result.fields[key].confidence} />
            </div>
          ))}
          <div className="space-y-1">
            <TextField label={f.budget} type="number" min={0} value={budget} placeholder={i.notFound} onChange={(e) => setBudget(e.target.value)} data-testid="intake-budget" />
            <Confidence value={result.fields.budget.confidence} />
          </div>
        </div>
      </FormSection>

      <div className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-900">{i.qualification}</p>
          <ScoreBadge score={result.score} />
        </div>
        <ProgressBar value={result.score.value} tone={gradeTone[result.score.grade]} label={i.qualification} />
        <ul className="grid gap-1.5 text-sm text-slate-600 sm:grid-cols-2">
          {result.score.reasons.map((reason) => {
            const negative = reason.code === "missingContact" || reason.code === "vague";
            const Icon = negative ? CircleX : CircleCheck;
            return (
              <li key={reason.code} className="flex items-center gap-2">
                <Icon className={cn("size-4 shrink-0", negative ? "text-rose-400" : "text-emerald-500")} />
                {describeQualification(t, fmt, reason)}
              </li>
            );
          })}
        </ul>
      </div>
    </form>
  );
}

function Confidence({ value }: { value: number }) {
  const { t } = useSalesI18n();
  if (value === 0) return <Badge tone="neutral" className="text-[11px]">{t.intake.notFound}</Badge>;
  const tone = value >= 0.85 ? "success" : value >= 0.7 ? "warning" : "danger";
  return <Badge tone={tone} className="text-[11px]">{t.intake.confidence}: {Math.round(value * 100)}%</Badge>;
}
