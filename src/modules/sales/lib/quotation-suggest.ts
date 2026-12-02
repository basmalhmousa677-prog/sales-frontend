import type { Deal, Lead, PriceItem, Quotation, QuotationSuggestion, SuggestedItem } from "../types";

/**
 * Quotation agent ("يسأل أولاً") — SIMULATION of the proposing step.
 * On the server a model proposes lines from the deal, the company's prices and
 * similar past quotations. Whatever it proposes goes through `verifyAgainstPriceList`:
 * every line must match an active price-list item, and the price always comes
 * from the price list, not from the model (rule 3). Totals and tax are computed
 * by `quotation-math.ts` (rule 2). A human approves and sends (rule 1).
 */

const normalize = (text: string) => text.toLowerCase().replace(/[ً-ْ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه");

/** Raw proposal: what a model might return (ids may be wrong or made up). */
type RawLine = { priceItemId: string; quantity: number; source: SuggestedItem["source"] };

function proposeLines(deal: Deal, lead: Lead | undefined, priceList: PriceItem[], quotations: Quotation[]) {
  const text = normalize([deal.title, lead?.need ?? "", lead?.notes ?? ""].join(" "));
  const lines: RawLine[] = [];

  // 1. Similar past quotations: same item ids that won before for similar text.
  const similar = quotations.filter(
    (q) => q.dealId !== deal.id && q.items.some((i) => i.priceItemId) && ["accepted", "invoiced", "sent"].includes(q.status) &&
      q.items.some((i) => normalize(i.description).split(" ").some((word) => word.length > 3 && text.includes(word))),
  );
  for (const q of similar.slice(0, 2)) {
    for (const i of q.items) if (i.priceItemId) lines.push({ priceItemId: i.priceItemId, quantity: i.quantity, source: "similarQuote" });
  }

  // 2. Keyword match against the company's own price list.
  for (const item of priceList) {
    if (item.keywords.some((k) => text.includes(normalize(k)))) lines.push({ priceItemId: item.id, quantity: 1, source: "keyword" });
  }
  return { lines, similarQuoteIds: similar.slice(0, 2).map((q) => q.id) };
}

/** Rule 3: anything that doesn't match the company's records is dropped. */
export function verifyAgainstPriceList(lines: RawLine[], priceList: PriceItem[]) {
  const byId = new Map(priceList.filter((p) => p.active).map((p) => [p.id, p]));
  const seen = new Set<string>();
  const items: SuggestedItem[] = [];
  let dropped = 0;
  for (const line of lines) {
    const item = byId.get(line.priceItemId);
    if (!item) {
      dropped++;
      continue;
    }
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    items.push({ priceItemId: item.id, description: item.name, quantity: Math.max(1, Math.round(line.quantity)), unitPrice: item.unitPrice, source: line.source });
  }
  return { items, dropped };
}

export function suggestQuotation(deal: Deal, lead: Lead | undefined, priceList: PriceItem[], quotations: Quotation[]): QuotationSuggestion {
  const { lines, similarQuoteIds } = proposeLines(deal, lead, priceList, quotations);
  const { items, dropped } = verifyAgainstPriceList(lines, priceList);
  return { items: items.slice(0, 6), similarQuoteIds, dropped, costUsd: 0.019 };
}
