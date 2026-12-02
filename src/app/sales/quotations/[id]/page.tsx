import type { Metadata } from "next";
import { QuotationDetailPage } from "@/modules/sales/pages";

export async function generateMetadata(props: PageProps<"/sales/quotations/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  return { title: id };
}

export default async function Page(props: PageProps<"/sales/quotations/[id]">) {
  const { id } = await props.params;
  return <QuotationDetailPage id={id} />;
}
