import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { listOrganizations } from "@/lib/organizations/repository";
import { Denied, DatabaseError } from "./access";
export default async function Organizations() {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <Denied />;
  let organizations;
  try { organizations = await listOrganizations(); } catch { return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="text-3xl font-bold">Quản lý tổ chức</h1><DatabaseError /></main>; }
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <Link href="/staff" className="underline">Về khu vực người phụ trách</Link>
    <h1 className="my-6 text-3xl font-bold">Quản lý tổ chức</h1>
    <Link href="/staff/organizations/new" className="text-emerald-800 underline">Tạo hồ sơ tổ chức</Link>
    {organizations.length === 0 ? <p className="mt-6">Chưa có hồ sơ tổ chức.</p> : <ul className="mt-6 space-y-4">{organizations.map((o) => <li key={o.id} className="break-words rounded border bg-white p-4"><Link href={`/staff/organizations/${o.id}`} className="font-semibold underline">{o.name}</Link><p>{o.code} — {o.type === "school" ? "Nhà trường" : "Đơn vị giáo dục"}</p></li>)}</ul>}
  </main>;
}
