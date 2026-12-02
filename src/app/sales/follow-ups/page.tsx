import type { Metadata } from "next";
import { getSalesI18n } from "@/modules/sales/i18n/server";
import { FollowUpsPage } from "@/modules/sales/pages";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getSalesI18n();
  return { title: t.nav.followUps };
}

export default FollowUpsPage;
