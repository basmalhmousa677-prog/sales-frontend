"use client";

import { Lock, Pencil, Percent, Plus, Save, Tags } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { Badge, Button, Card, CardContent, CardHeader, DataTable, EmptyState, Modal, PageHeader, TextField, toneStyles, type Column } from "@/shared/ui";
import { savePriceItem, updateSettings } from "../../actions";
import { DEAL_STAGES, dealStageTone, isOpenStage } from "../../config/status";
import { useSalesI18n } from "../../i18n/client";
import type { PriceItem, PriceItemInput, SalesSettings } from "../../types";
import { useActionRunner } from "../shared/useActionRunner";

export function SettingsView({ settings, priceList }: { settings: SalesSettings; priceList: PriceItem[] }) {
  const { t } = useSalesI18n();
  return (
    <div className="space-y-6">
      <PageHeader title={t.settings.title} description={t.settings.description} />
      <div className="grid gap-6 xl:grid-cols-5">
        <ProbabilitiesCard settings={settings} />
        <PriceListCard priceList={priceList} />
      </div>
    </div>
  );
}

function ProbabilitiesCard({ settings }: { settings: SalesSettings }) {
  const { t } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const s = t.settings;
  const [values, setValues] = useState(() => Object.fromEntries(DEAL_STAGES.map((stage) => [stage, String(settings.stageProbabilities[stage])])));
  const [staleDays, setStaleDays] = useState(String(settings.staleAfterDays));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const stageProbabilities = Object.fromEntries(DEAL_STAGES.map((stage) => [stage, Number(values[stage])])) as SalesSettings["stageProbabilities"];
    run(() => updateSettings({ stageProbabilities, staleAfterDays: Number(staleDays) }), { success: s.saved });
  };

  return (
    <Card className="xl:col-span-2">
      <CardHeader title={s.probabilities} description={s.probabilitiesHint} />
      <CardContent>
        <form onSubmit={submit} className="space-y-4" data-testid="settings-form">
          <ul className="space-y-2.5">
            {DEAL_STAGES.map((stage) => {
              const open = isOpenStage(stage);
              return (
                <li key={stage} className="flex items-center gap-3">
                  <span className={cn("size-2.5 rounded-full", toneStyles[dealStageTone[stage]].dot)} />
                  <label htmlFor={`p-${stage}`} className="flex-1 text-sm font-medium text-slate-700">{t.status.stage[stage]}</label>
                  {open ? (
                    <div className="relative w-28">
                      <input
                        id={`p-${stage}`}
                        type="number"
                        min={0}
                        max={100}
                        required
                        value={values[stage]}
                        onChange={(e) => setValues((v) => ({ ...v, [stage]: e.target.value }))}
                        className="h-10 w-full rounded-xl border border-slate-200 bg-white pe-8 ps-3 text-sm tabular-nums focus:border-primary-400 focus:outline-none focus:ring-4 focus:ring-primary-100"
                      />
                      <Percent className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
                    </div>
                  ) : (
                    <span className="inline-flex w-28 items-center justify-end gap-1.5 text-sm tabular-nums text-slate-500">
                      <Lock className="size-3.5" />{values[stage]}% <span className="text-xs">({s.fixed})</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="border-t border-slate-100 pt-4">
            <TextField label={s.staleDays} hint={s.staleDaysHint} type="number" min={1} max={90} value={staleDays} onChange={(e) => setStaleDays(e.target.value)} required />
          </div>
          <Button type="submit" disabled={pending} className="w-full"><Save />{s.save}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function PriceListCard({ priceList }: { priceList: PriceItem[] }) {
  const { t, fmt } = useSalesI18n();
  const s = t.settings;
  const [editing, setEditing] = useState<{ item?: PriceItem; key: number } | null>(null);
  const open = (item?: PriceItem) => setEditing((c) => ({ item, key: (c?.key ?? 0) + 1 }));

  const columns: Column<PriceItem>[] = [
    { key: "name", header: s.columns.name, cell: (p) => <span className="font-medium text-slate-900">{p.name}</span> },
    { key: "unit", header: s.columns.unit, cell: (p) => p.unit },
    { key: "price", header: s.columns.price, cell: (p) => <bdi className="font-semibold tabular-nums">{fmt.money(p.unitPrice)}</bdi> },
    {
      key: "keywords",
      header: s.columns.keywords,
      cell: (p) => <span className="line-clamp-1 text-xs text-slate-500">{p.keywords.join("، ")}</span>,
    },
    { key: "active", header: s.columns.active, cell: (p) => <Badge tone={p.active ? "success" : "neutral"}>{p.active ? s.yes : s.no}</Badge> },
    {
      key: "edit",
      header: <span className="sr-only">{s.editItem}</span>,
      cell: (p) => (
        <Button variant="ghost" size="icon" aria-label={`${s.editItem}: ${p.name}`} onClick={() => open(p)}>
          <Pencil />
        </Button>
      ),
    },
  ];

  return (
    <Card className="xl:col-span-3">
      <CardHeader title={s.priceList} description={s.priceListHint} action={<Button size="sm" onClick={() => open()}><Plus />{s.addItem}</Button>} />
      <DataTable columns={columns} rows={priceList} getRowKey={(p) => p.id} empty={<EmptyState icon={<Tags />} title={s.priceList} />} />
      {editing && <PriceItemModal key={editing.key} item={editing.item} onClose={() => setEditing(null)} />}
    </Card>
  );
}

function PriceItemModal({ item, onClose }: { item?: PriceItem; onClose: () => void }) {
  const { t, common } = useSalesI18n();
  const { run, pending } = useActionRunner();
  const f = t.settings.form;
  const [name, setName] = useState(item?.name ?? "");
  const [unit, setUnit] = useState(item?.unit ?? "");
  const [price, setPrice] = useState(item ? String(item.unitPrice) : "");
  const [keywords, setKeywords] = useState(item?.keywords.join(", ") ?? "");
  const [active, setActive] = useState(item?.active ?? true);
  const formId = useId();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const input: PriceItemInput = { name, unit, unitPrice: Number(price), keywords: keywords.split(/[,،]/), active };
    run(() => savePriceItem(input, item?.id), { success: t.settings.priceSaved, onSuccess: onClose });
  };

  return (
    <Modal
      open
      onClose={onClose}
      icon={item ? <Pencil /> : <Tags />}
      title={item ? t.settings.editItem : t.settings.addItem}
      description={t.settings.itemDescription}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
          <Button type="submit" form={formId} disabled={pending}>{f.save}</Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        <TextField label={f.name} value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={f.unit} value={unit} onChange={(e) => setUnit(e.target.value)} required />
          <TextField label={f.price} type="number" min={0} step="0.001" value={price} onChange={(e) => setPrice(e.target.value)} required />
        </div>
        <TextField label={f.keywords} value={keywords} onChange={(e) => setKeywords(e.target.value)} />
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 text-sm text-slate-700 hover:bg-slate-50">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="size-4 rounded border-slate-300 accent-primary-600" />
          {f.active}
        </label>
      </form>
    </Modal>
  );
}
