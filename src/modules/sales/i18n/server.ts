import { getI18n } from "@/shared/i18n/server";
import { getCurrentCompany } from "@/shared/tenant/server";
import { salesMessages } from ".";

/** Sales strings + shared i18n for Server Components. */
export async function getSalesI18n() {
  const company = await getCurrentCompany();
  const i18n = await getI18n(company.currency);
  return { ...i18n, t: salesMessages[i18n.locale], company };
}
