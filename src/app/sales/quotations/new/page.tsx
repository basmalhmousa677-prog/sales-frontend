import type { Metadata } from "next";
import { getSalesI18n } from "@/modules/sales/i18n/server";
import { NewQuotationPage } from "@/modules/sales/pages";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getSalesI18n();
  return { title: t.quotations.editor.title };
}

export default async function Page(props: PageProps<"/sales/quotations/new">) {
  const { lead, deal } = await props.searchParams;
  return <NewQuotationPage leadId={typeof lead === "string" ? lead : undefined} dealId={typeof deal === "string" ? deal : undefined} />;
}
