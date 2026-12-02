import type { QuotationItem, QuotationTotals } from "../types";

/**
 * All money maths happens here, in code, never in the AI model (proposal rule).
 * Used by the editor (live preview) and re-run on the server when saving.
 * JOD has 3 decimals (fils).
 */
export const roundMoney = (value: number) => Math.round(value * 1000) / 1000;

export function lineTotal(item: Pick<QuotationItem, "quantity" | "unitPrice">) {
  return roundMoney(item.quantity * item.unitPrice);
}

export function computeTotals(
  items: Pick<QuotationItem, "quantity" | "unitPrice">[],
  discountPct: number,
  taxRate: number,
): QuotationTotals {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + lineTotal(item), 0));
  const discount = roundMoney((subtotal * clamp(discountPct, 0, 100)) / 100);
  const taxable = roundMoney(subtotal - discount);
  const tax = roundMoney(taxable * taxRate);
  return { subtotal, discount, taxable, tax, total: roundMoney(taxable + tax) };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
}
