import Link from "next/link";
export function Denied() {
  return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="text-3xl font-bold">Không có quyền truy cập</h1><Link href="/staff" className="mt-6 block underline">Về khu vực người phụ trách</Link></main>;
}
export function DatabaseError() { return <p role="alert" aria-label="Lỗi dữ liệu" className="my-6 text-red-800">Không thể tải hồ sơ. Vui lòng thử lại sau.</p>; }
