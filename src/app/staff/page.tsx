import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canAccessAdmin, canManageOrganizations, roleLabels } from "@/lib/auth/permissions";
import { logout } from "./actions";
export default async function Staff() {
  const account = await requireAccount();
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <h1 className="text-3xl font-bold">Khu vực người phụ trách</h1>
    <p className="mt-6">Xin chào, {account.name}</p>
    <p className="mt-2">{account.email}</p>
    <p className="mt-2">Vai trò: {roleLabels[account.role]}</p>
    {canAccessAdmin(account.role) && <Link className="mt-6 block text-emerald-800 underline" href="/staff/admin">Khu vực quản trị</Link>}
    {canManageOrganizations(account.role) && <><Link className="mt-6 block text-emerald-800 underline" href="/staff/organizations">Quản lý tổ chức</Link><Link className="mt-3 block text-emerald-800 underline" href="/staff/teachers">Giáo viên</Link><Link className="mt-3 block text-emerald-800 underline" href="/staff/classes">Lớp</Link><Link className="mt-3 block text-emerald-800 underline" href="/staff/documents">Tài liệu lịch sử</Link></>}
    {account.role !== "admin" && account.organizationId && <Link className="mt-6 block text-emerald-800 underline" href="/staff/scripts">Kịch bản</Link>}
    {account.role === "admin" && <Link className="mt-3 block text-emerald-800 underline" href="/staff/scripts">Kịch bản</Link>}
    {(account.role === "admin" || (account.role === "teacher" && account.organizationId)) && <Link className="mt-3 block text-emerald-800 underline" href="/staff/trips">Chuyến đi</Link>}
    <form action={logout}><button className="mt-6 rounded bg-emerald-800 px-4 py-3 text-white">Đăng xuất</button></form>
  </main>;
}
