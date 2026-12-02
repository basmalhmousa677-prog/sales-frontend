import { cookies } from "next/headers";
import { COMPANY_COOKIE, findCompany } from "./config";

/** The company the current user is working in (server only). */
export async function getCurrentCompany() {
  return findCompany((await cookies()).get(COMPANY_COOKIE)?.value);
}
