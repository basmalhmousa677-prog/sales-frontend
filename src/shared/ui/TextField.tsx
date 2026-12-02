"use client";

import { ChevronDown, Search } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export const inputStyles =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm transition " +
  "placeholder:text-slate-400 focus:border-primary-400 focus:outline-none focus:ring-4 focus:ring-primary-100 " +
  "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

type FieldShellProps = { label: string; hint?: ReactNode; error?: string; className?: string; id: string; children: ReactNode };

function FieldShell({ label, hint, error, className, id, children }: FieldShellProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {(error || hint) && <p className={cn("text-xs", error ? "text-rose-600" : "text-slate-500")}>{error ?? hint}</p>}
    </div>
  );
}

type BaseFieldProps = { label: string; hint?: ReactNode; error?: string };

export function TextField({ label, hint, error, id, className, ...props }: ComponentProps<"input"> & BaseFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} id={inputId}>
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        className={cn(inputStyles, "h-10", error && "border-rose-400 focus:border-rose-400 focus:ring-rose-100")}
        {...props}
      />
    </FieldShell>
  );
}

export function TextAreaField({ label, hint, error, id, className, ...props }: ComponentProps<"textarea"> & BaseFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} id={inputId}>
      <textarea id={inputId} aria-invalid={Boolean(error)} className={cn(inputStyles, "min-h-24 py-2.5 leading-relaxed")} {...props} />
    </FieldShell>
  );
}

export type SelectOption = { value: string; label: string };

export function SelectField({
  label,
  hint,
  error,
  id,
  className,
  options,
  ...props
}: ComponentProps<"select"> & BaseFieldProps & { options: SelectOption[] }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} id={inputId}>
      <NativeSelect id={inputId} options={options} {...props} />
    </FieldShell>
  );
}

/** Styled `<select>` without a label, e.g. for toolbars. */
export function NativeSelect({ options, className, ...props }: ComponentProps<"select"> & { options: SelectOption[] }) {
  return (
    <div className={cn("relative", className)}>
      <select className={cn(inputStyles, "h-10 appearance-none pe-9")} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

export function SearchInput({ className, ...props }: ComponentProps<"input">) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
      <input type="search" className={cn(inputStyles, "h-10 ps-9")} {...props} />
    </div>
  );
}
