import { FadeIn } from "@/shared/motion";
import { CustomersView } from "../components/customers";
import { getCustomers } from "../services";

export async function CustomersPage() {
  const customers = await getCustomers();
  return (
    <FadeIn>
      <CustomersView customers={customers} />
    </FadeIn>
  );
}
