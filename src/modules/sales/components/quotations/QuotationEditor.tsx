"use client";

import { Bot, Plus, Send, ShieldAlert, ShieldCheck, Sparkles, Tag, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Badge, Button, Card, CardContent, CardHeader, NativeSelect, PageHeader, SelectField, TextAreaField, TextField, inputStyles } from "@/shared/ui";
import { saveQuotation, suggestQuotationItems } from "../../actions";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";
import { describePolicy } from "../../lib/describe";
import { quotationApprovalReasons } from "../../lib/policies";
import { computeTotals, lineTotal } from "../../lib/quotation-math";
import type { DealView, Lead, PriceItem, QuotationSuggestion } from "../../types";
import { useActionRunner } from "../shared/useActionRunner";

type ItemDraft = { key: number; description: string; quantity: string; unitPrice: string; priceItemId?: string; suggested?: boolean };

type QuotationEditorProps = {
  leads: Lead[];
  deals: DealView[];
  priceList: PriceItem[];
  /** Existing customers, so the approval preview matches the server's "new client" rule. */
  customerNames: string[];
  taxRate: number;
  initialLeadId?: string;
  initialDealId?: string;
};

let itemKey = 0;
const newItem = (): ItemDraft => ({ key: ++itemKey, description: "", quantity: "1", unitPrice: "" });
const isEmpty = (item: ItemDraft) => !item.description.trim() && !item.unitPrice;

export function QuotationEditor({ leads, deals, priceList, customerNames, taxRate, initialLeadId, initialDealId }: QuotationEditorProps) {
  const { t, fmt, common } = useSalesI18n();
  const router = useRouter();
  const { run, pending } = useActionRunner();
  const suggester = useActionRunner();
  const initialDeal = deals.find((d) => d.id === initialDealId);
  const initialLead = leads.find((l) => l.id === (initialLeadId ?? initialDeal?.leadId));

  const [dealId, setDealId] = useState(initialDeal?.id ?? "");
  const [leadId, setLeadId] = useState(initialLead?.id ?? "");
  const [client, setClient] = useState(initialDeal?.client ?? initialLead?.company ?? "");
  const [suggestion, setSuggestion] = useState<QuotationSuggestion | null>(null);
  const [validUntil, setValidUntil] = useState(() => new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10));
  const [items, setItems] = useState<ItemDraft[]>(() => [
    initialDeal ? newItem() : { ...newItem(), description: initialLead?.need ?? "", unitPrice: initialLead?.budget ? String(initialLead.budget) : "" },
  ]);
  const [discount, setDiscount] = useState("0");
  const [notes, setNotes] = useState("");

  const parsed = items.map((item) => ({ description: item.description, quantity: Number(item.quantity) || 0, unitPrice: Number(item.unitPrice) || 0, priceItemId: item.priceItemId }));
  const discountPct = Math.min(100, Math.max(0, Number(discount) || 0));
  const totals = computeTotals(parsed, discountPct, taxRate);
  const isNewClient = !customerNames.some((name) => name.trim().toLowerCase() === client.trim().toLowerCase());
  const approvalReasons = quotationApprovalReasons(discountPct, totals, isNewClient);
  const e = t.quotations.editor;

  const update = (key: number, patch: Partial<ItemDraft>) => setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  /** New lines replace an empty starter line; otherwise they're appended. */
  const addLines = (lines: ItemDraft[]) =>
    setItems((current) => {
      const kept = current.filter((item) => !isEmpty(item));
      const known = new Set(kept.map((item) => item.priceItemId).filter(Boolean));
      return [...kept, ...lines.filter((line) => !line.priceItemId || !known.has(line.priceItemId))];
    });

  const addFromPriceList = (id: string) => {
    const item = priceList.find((p) => p.id === id);
    if (item) addLines([{ ...newItem(), description: item.name, unitPrice: String(item.unitPrice), priceItemId: item.id }]);
  };

  const suggest = () =>
    suggester.run(() => suggestQuotationItems(dealId), {
      onSuccess: (data) => {
        setSuggestion(data);
        addLines(
          data.items.map((s) => ({ ...newItem(), description: s.description, quantity: String(s.quantity), unitPrice: String(s.unitPrice), priceItemId: s.priceItemId, suggested: true })),
        );
      },
    });

  const selectDeal = (id: string) => {
    setDealId(id);
    setSuggestion(null);
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    setClient(deal.client);
    if (deal.leadId) setLeadId(deal.leadId);
  };

  const save = (submit: boolean) => {
    run(
      () =>
        saveQuotation(
          {
            client,
            leadId: leadId || undefined,
            dealId: dealId || undefined,
            validUntil,
            items: parsed.map((p, i) => ({ ...p, id: String(i) })),
            discountPct,
            notes: notes || undefined,
            suggested: items.some((item) => item.suggested),
          },
          submit,
        ),
      {
        success: (data) => (data.status === "pending_approval" ? t.quotations.toast.pending : data.status === "sent" ? t.quotations.toast.sent : t.quotations.toast.draft),
        onSuccess: (data) => router.push(salesRoutes.quotation(data.id)),
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title={e.title} description={e.description} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label={e.linkDeal}
                value={dealId}
                onChange={(event) => selectDeal(event.target.value)}
                options={[{ value: "", label: e.noDeal }, ...deals.map((d) => ({ value: d.id, label: `${d.title} — ${d.client}` }))]}
              />
              <SelectField
                label={e.linkLead}
                value={leadId}
                onChange={(event) => {
                  setLeadId(event.target.value);
                  const lead = leads.find((l) => l.id === event.target.value);
                  if (lead) setClient(lead.company);
                }}
                options={[{ value: "", label: e.noLead }, ...leads.map((l) => ({ value: l.id, label: `${l.name} — ${l.company}` }))]}
              />
              <TextField label={e.client} value={client} onChange={(event) => setClient(event.target.value)} placeholder={e.clientPlaceholder} required />
              <TextField label={e.validUntil} type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} />
            </CardContent>
          </Card>

          <Card className="border-violet-200/70 bg-violet-50/30 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="flex max-w-xl items-start gap-2 text-sm text-slate-600">
                <Bot className="mt-0.5 size-4 shrink-0 text-violet-600" />
                {e.suggestHint}
              </p>
              <Button variant="secondary" size="sm" onClick={suggest} disabled={!dealId || suggester.pending} data-testid="suggest-lines">
                <Sparkles />{e.suggest}
              </Button>
            </div>
            {suggestion && (
              <div className="mt-3 space-y-1 text-xs" data-testid="suggestion-result">
                <p className="font-medium text-violet-800">{suggestion.items.length ? e.suggested(suggestion.items.length) : e.suggestNone}</p>
                {suggestion.similarQuoteIds.length > 0 && <p className="text-slate-500">{e.suggestedFrom(suggestion.similarQuoteIds.join(", "))}</p>}
                {suggestion.dropped > 0 && <p className="text-amber-700">{e.dropped(suggestion.dropped)}</p>}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title={e.items}
              action={
                <div className="flex flex-wrap gap-2">
                  <NativeSelect
                    aria-label={e.fromPriceList}
                    value=""
                    onChange={(event) => addFromPriceList(event.target.value)}
                    options={[{ value: "", label: e.addFromPriceList }, ...priceList.map((p) => ({ value: p.id, label: `${p.name} — ${fmt.money(p.unitPrice)} / ${p.unit}` }))]}
                    className="w-60"
                  />
                  <Button variant="secondary" size="sm" onClick={() => setItems((c) => [...c, newItem()])}><Plus />{e.addItem}</Button>
                </div>
              }
            />
            <CardContent className="space-y-2">
              <div className="hidden grid-cols-[1fr_80px_120px_110px_36px] gap-2 px-1 text-xs font-semibold text-slate-500 md:grid">
                <span>{e.description_}</span><span>{e.quantity}</span><span>{e.unitPrice}</span><span>{e.lineTotal}</span><span />
              </div>
              <AnimatePresence initial={false}>
                {items.map((item, index) => (
                  <motion.div
                    key={item.key}
                    layout
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="grid grid-cols-2 gap-2 rounded-xl border border-slate-100 p-2 md:grid-cols-[1fr_80px_120px_110px_36px] md:border-0 md:p-0"
                  >
                    <div className="relative col-span-2 md:col-span-1">
                      <input aria-label={e.description_} className={cn(inputStyles, "h-10", item.priceItemId && "pe-28")} value={item.description} placeholder={e.description_} onChange={(ev) => update(item.key, { description: ev.target.value })} />
                      {item.priceItemId && (
                        <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2">
                          <Badge tone={item.suggested ? "violet" : "neutral"}>
                            {item.suggested ? <Sparkles className="size-3" /> : <Tag className="size-3" />}
                            {item.suggested ? e.agentTag : e.priceListTag}
                          </Badge>
                        </span>
                      )}
                    </div>
                    <input aria-label={e.quantity} type="number" min={1} className={cn(inputStyles, "h-10")} value={item.quantity} onChange={(ev) => update(item.key, { quantity: ev.target.value })} />
                    <input aria-label={e.unitPrice} type="number" min={0} step="0.001" className={cn(inputStyles, "h-10")} value={item.unitPrice} placeholder="0" onChange={(ev) => update(item.key, { unitPrice: ev.target.value })} />
                    <bdi className="flex h-10 items-center text-sm font-semibold tabular-nums text-slate-900">{fmt.money(lineTotal(parsed[index]), 2)}</bdi>
                    <Button variant="ghost" size="icon" aria-label={e.removeItem} disabled={items.length === 1} onClick={() => setItems((c) => c.filter((i) => i.key !== item.key))} className="hover:text-rose-600">
                      <Trash2 />
                    </Button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <TextField label={e.discount} type="number" min={0} max={100} value={discount} onChange={(event) => setDiscount(event.target.value)} />
              <TextAreaField label={e.notes} value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className="sm:col-span-2" />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card>
            <CardHeader title={e.summary} />
            <CardContent>
              <dl className="space-y-2.5 text-sm" data-testid="quotation-totals">
                <SummaryRow label={e.subtotal} value={fmt.money(totals.subtotal, 3)} />
                <SummaryRow label={e.discountAmount} value={fmt.money(-totals.discount, 3)} muted />
                <SummaryRow label={e.taxable} value={fmt.money(totals.taxable, 3)} />
                <SummaryRow label={e.tax(fmt.percent(taxRate * 100, 0))} value={fmt.money(totals.tax, 3)} muted />
                <div className="border-t border-dashed border-slate-200 pt-2.5">
                  <SummaryRow label={e.total} value={fmt.money(totals.total, 3)} strong testId="quotation-total" />
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className={cn("p-4 text-sm", approvalReasons.length ? "border-amber-200 bg-amber-50/60" : "border-emerald-200 bg-emerald-50/50")}>
            {approvalReasons.length ? (
              <div className="space-y-2 text-amber-900">
                <p className="flex items-center gap-2 font-medium"><ShieldAlert className="size-4" />{e.approvalNeeded}</p>
                <ul className="list-disc space-y-1 ps-6 text-xs">{approvalReasons.map((r) => <li key={r.code}>{describePolicy(t, fmt, r)}</li>)}</ul>
              </div>
            ) : (
              <p className="flex items-center gap-2 font-medium text-emerald-800"><ShieldCheck className="size-4" />{e.approvalNotNeeded}</p>
            )}
          </Card>

          <div className="flex flex-col gap-2">
            <Button onClick={() => save(true)} disabled={pending}><Send />{e.saveAndSend}</Button>
            <Button variant="secondary" onClick={() => save(false)} disabled={pending}>{e.saveDraft}</Button>
            <Button variant="ghost" onClick={() => router.push(salesRoutes.quotations)}>{common.cancel}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({ label, value, muted, strong, testId }: { label: string; value: string; muted?: boolean; strong?: boolean; testId?: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={cn(muted ? "text-slate-500" : "text-slate-700", strong && "text-base font-semibold text-slate-900")}>{label}</dt>
      <dd data-testid={testId} className={cn("tabular-nums", strong ? "text-lg font-bold text-primary-700" : "font-medium text-slate-900")}>
        <bdi>{value}</bdi>
      </dd>
    </div>
  );
}
