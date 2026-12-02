import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { findOrganization } from "@/lib/organizations/repository";
import { Denied, DatabaseError } from "../access";
import OrganizationForm from "../organization-form";
export default async function OrganizationDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <Denied />;
  const { id } = await params;
  let organization;
  try { organization = await findOrganization(id); } catch { return <main className="mx-auto max-w-3xl px-6 py-16"><DatabaseError /></main>; }
  if (!organization) notFound();
  const { saved } = await searchParams;
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href="/staff/organizations" className="underline">Danh sách tổ chức</Link><h1 className="my-6 text-3xl font-bold">Hồ sơ tổ chức</h1><p className="break-all text-sm">ID: {organization.id}</p>{saved === "1" && <p role="status" className="mt-4 text-emerald-800">Đã lưu hồ sơ.</p>}<OrganizationForm organization={organization} /></main>;
}
