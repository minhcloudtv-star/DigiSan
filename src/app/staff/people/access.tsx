import Link from "next/link";
export function PeopleDenied(){return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="text-3xl font-bold">Không có quyền truy cập</h1><Link href="/staff" className="mt-6 block underline">Về khu vực người phụ trách</Link></main>;}
export function PeopleError(){return <p role="alert">Không thể tải dữ liệu. Vui lòng thử lại sau.</p>;}
