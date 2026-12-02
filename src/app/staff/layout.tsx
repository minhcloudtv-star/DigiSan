import Link from "next/link";
import { currentAccount } from "@/lib/auth/session";
export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await currentAccount();
  if (!account) return children;
  return (
    <div className="staff-shell">
      <aside aria-label="Điều hướng khu vực phụ trách">
        <Link className="monogram" href="/staff" aria-label="Trang làm việc">
          Hq.
        </Link>
        <p>AI HERITAGE</p>
        <nav>
          <Link href="/staff">Bàn làm việc</Link>
          {account.role !== "expert" && (
            <Link href="/staff/trips">Hồ sơ chuyến đi</Link>
          )}
          <Link href="/staff/scripts">Kho nội dung</Link>
          {account.role === "expert" && (
            <Link href="/staff/scripts/review">Hồ sơ được giao</Link>
          )}
          {account.role === "teacher" && (
            <Link href="/staff/scripts/teacher-review">Hàng chờ hoạt động</Link>
          )}
          {account.role === "admin" && (
            <Link href="/staff/admin">Quản trị hệ thống</Link>
          )}
          <Link href="/journeys">Thư viện hành trình</Link>
        </nav>
      </aside>
      <div>{children}</div>
    </div>
  );
}
