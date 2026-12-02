"use client";

import { Settings2 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader, buttonStyles } from "@/shared/ui";
import { salesRoutes } from "../../config/routes";
import { useSalesI18n } from "../../i18n/client";

/** Same header as the leads page: title, description and actions (view toggle + settings). */
type PipelineHeaderProps = { viewToggle?: ReactNode };

export function PipelineHeader({ viewToggle }: PipelineHeaderProps) {
  const { t } = useSalesI18n();
  const p = t.pipeline;
  return (
    <PageHeader
      title={p.title}
      description={p.description}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {viewToggle}
          <Link href={salesRoutes.settings} className={buttonStyles({ variant: "secondary" })}>
            <Settings2 />{p.editProbabilities}
          </Link>
        </div>
      }
    />
  );
}
