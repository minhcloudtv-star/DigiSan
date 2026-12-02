import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { Denied } from "../access";
import OrganizationForm from "../organization-form";
export default async function NewOrganization() {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <Denied />;
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href="/staff/organizations" className="underline">Danh sách tổ chức</Link><h1 className="my-6 text-3xl font-bold">Tạo hồ sơ tổ chức</h1><OrganizationForm /></main>;
}
