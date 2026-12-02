import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { Tone } from "@/shared/ui";
import type { CompanySummary } from "@/shared/tenant/config";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** e.g. pending approvals count. Hidden when 0 or undefined. */
  badge?: number;
  badgeTone?: "primary" | "danger";
};

export type NavSection = {
  title?: string;
  items: NavItem[];
};

export type ShellBrand = {
  name: string;
  /** The module the user is in, e.g. "قسم المبيعات". */
  module: string;
};

/** A link in the user menu, added by the module (e.g. its settings). */
export type ShellLink = {
  icon: ReactNode;
  tone?: Tone;
  title: string;
  description?: string;
  href: string;
};

/** One line in the top bar's notifications menu. Modules build these; the shell only shows them. */
export type ShellNotification = {
  id: string;
  icon: ReactNode;
  tone: Tone;
  title: string;
  description?: string;
  href: string;
  /** Counts toward the red badge on the bell (needs action, not just information). */
  urgent?: boolean;
};

export type ShellTenant = {
  companies: CompanySummary[];
  currentCompanyId: string;
};
