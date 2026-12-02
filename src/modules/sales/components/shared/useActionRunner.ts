"use client";

import { useTransition } from "react";
import { useToast } from "@/shared/ui";
import type { ActionResult } from "../../actions";
import { useSalesI18n } from "../../i18n/client";

/**
 * Runs a server action inside a transition and shows a translated toast.
 * `run(() => saveLead(input), { success: t.leads.toast.created, onSuccess })`
 */
export function useActionRunner() {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const { t } = useSalesI18n();

  function run<T>(
    action: () => Promise<ActionResult<T>>,
    options: { success?: string | ((data: T) => string); onSuccess?: (data: T) => void } = {},
  ) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast({ title: t.errors[result.error], tone: "error" });
        return;
      }
      const message = typeof options.success === "function" ? options.success(result.data) : options.success;
      if (message) toast({ title: message });
      options.onSuccess?.(result.data);
    });
  }

  return { run, pending };
}
