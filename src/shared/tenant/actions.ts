"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { COMPANY_COOKIE, companies } from "./config";

export async function setCompany(companyId: string) {
  if (!companies.some((company) => company.id === companyId)) return;
  (await cookies()).set(COMPANY_COOKIE, companyId, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  refresh();
}
