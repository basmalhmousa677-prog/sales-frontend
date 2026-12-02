import { redirect } from "next/navigation";
import { salesRoutes } from "@/modules/sales/config/routes";

// The ERP home. Until a module picker exists, land on the sales dashboard.
export default function HomePage() {
  redirect(salesRoutes.dashboard);
}
