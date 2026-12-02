import { SearchX } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/shared/i18n/server";
import { EmptyState, buttonStyles } from "@/shared/ui";

export default async function NotFound() {
  const { common } = await getI18n();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <EmptyState icon={<SearchX />} title={common.notFoundTitle} />
      <Link href="/" className={buttonStyles()}>{common.backHome}</Link>
    </div>
  );
}
