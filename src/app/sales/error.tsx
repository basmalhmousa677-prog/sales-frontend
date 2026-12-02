"use client";

import { TriangleAlert } from "lucide-react";
import { useI18n } from "@/shared/i18n/client";
import { Button, Card, EmptyState } from "@/shared/ui";

export default function SalesError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { common } = useI18n();
  return (
    <Card>
      <EmptyState icon={<TriangleAlert />} title={common.errorTitle} description={common.errorDescription} />
      <div className="flex justify-center pb-8">
        <Button onClick={reset}>{common.retry}</Button>
      </div>
    </Card>
  );
}
