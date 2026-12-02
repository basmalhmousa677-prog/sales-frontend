import { redirect } from "next/navigation";
import { salesRoutes } from "@/modules/sales/config/routes";

export default function SalesIndex() {
  redirect(salesRoutes.dashboard);
}
