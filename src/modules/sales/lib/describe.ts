import type { Formatters } from "@/shared/i18n/format";
import type { SalesMessages } from "../i18n";
import type { PolicyReasonCode, QualificationReasonCode, Reason } from "../types";

/** Turns a reason code + raw params into a translated sentence. */
function formatParams(code: string, params: Reason<string>["params"], fmt: Formatters) {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(params ?? {})) {
    if (typeof value !== "number") out[key] = String(value);
    else out[key] = code.startsWith("discount") ? fmt.percent(value, 0) : fmt.money(value);
  }
  return out;
}

export function describeQualification(t: SalesMessages, fmt: Formatters, reason: Reason<QualificationReasonCode>) {
  return t.reasons[reason.code](formatParams(reason.code, reason.params, fmt));
}

export function describePolicy(t: SalesMessages, fmt: Formatters, reason: Reason<PolicyReasonCode>) {
  return t.policy[reason.code](formatParams(reason.code, reason.params, fmt));
}
