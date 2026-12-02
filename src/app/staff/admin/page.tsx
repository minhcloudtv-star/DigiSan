import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canAccessAdmin } from "@/lib/auth/permissions";
export default async function Admin() {
  const account = await requireAccount();
  if (!canAccessAdmin(account.role)) return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="text-3xl font-bold">Không có quyền truy cập</h1><p className="my-6">Trang này chỉ dành cho quản trị.</p><Link href="/staff" className="underline">Về khu vực người phụ trách</Link></main>;
  return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="text-3xl font-bold">Khu vực quản trị</h1><p className="my-6">Bạn đã đăng nhập với quyền quản trị.</p><Link href="/staff" className="underline">Về khu vực người phụ trách</Link></main>;
}
