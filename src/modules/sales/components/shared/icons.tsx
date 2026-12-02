import {
  Bot,
  CalendarDays,
  FileText,
  Globe,
  Handshake,
  ListTodo,
  NotebookPen,
  Building2,
  Send,
  Settings2,
  Mail,
  MessageCircle,
  Mic,
  Phone,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Tone } from "@/shared/ui";
import type { ActivityType, AgentId, AuditAction, Channel, FollowUpType } from "../../types";

/** One icon per concept, used across all sales screens. */
export const channelIcon: Record<Channel, LucideIcon> = {
  whatsapp: MessageCircle,
  voice: Mic,
  email: Mail,
  phone: Phone,
  web: Globe,
  referral: Users,
};

export const followUpIcon: Record<FollowUpType, LucideIcon> = {
  call: Phone,
  email: Mail,
  meeting: CalendarDays,
  whatsapp: MessageCircle,
  task: ListTodo,
};

export const activityIcon: Record<ActivityType, LucideIcon> = {
  call: Phone,
  meeting: CalendarDays,
  message: MessageCircle,
  note: NotebookPen,
};

export const agentIcon: Record<AgentId, LucideIcon> = {
  intake: Bot,
  qualification: UserPlus,
  quotation: FileText,
  followUp: CalendarDays,
  forecast: TrendingUp,
};

/** Icon + tone for an audit action, grouped by area. */
export function auditVisual(action: AuditAction): { icon: LucideIcon; tone: Tone } {
  if (action.startsWith("approval")) return { icon: ShieldCheck, tone: "warning" };
  if (action === "customer.created") return { icon: Building2, tone: "success" };
  if (action === "message.sent") return { icon: Send, tone: "primary" };
  if (action === "deal.lost") return { icon: Handshake, tone: "neutral" };
  if (action.startsWith("settings") || action.startsWith("priceList")) return { icon: Settings2, tone: "neutral" };
  if (action === "activity.logged") return { icon: NotebookPen, tone: "info" };
  if (action.startsWith("quotation")) return { icon: FileText, tone: "primary" };
  if (action.startsWith("deal") || action === "lead.converted") return { icon: Handshake, tone: "success" };
  if (action.startsWith("followUp")) return { icon: CalendarDays, tone: "violet" };
  if (action.startsWith("forecast")) return { icon: TrendingUp, tone: "info" };
  return { icon: UserPlus, tone: "info" };
}
